import { sql } from "drizzle-orm";
import { check, index, snakeCase } from "drizzle-orm/sqlite-core";

/**
 * One row per thing a visitor did on the public site (views, reading depth, time, clicks, conversions).
 * Anonymous by design (ADR 0040): no cookie and no address; `visitor` is a salted hash of the client
 * that also carries the day, so the same person on two days is two visitors and cannot be followed.
 */
export const analyticsEvent = snakeCase.table(
  "analytics_event",
  (t) => ({
    id: t
      .text()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    /** view | read (value: 25/50/75/100) | time (value: seconds) | click | conversion | vital (value: ms) | nav (detail: the page it went to) | action (detail: what was used). */
    type: t.text().$type<"view" | "read" | "time" | "click" | "conversion" | "vital" | "nav" | "action">().notNull(),
    /** What the target is: a post, a project or any other screen. */
    targetKind: t.text().$type<"post" | "project" | "page">().notNull(),
    /** The post/project slug, or the screen's path ("/sobre"). */
    target: t.text().notNull(),
    /** Salted hash of the client and the day (never the address). */
    visitor: t.text().notNull(),
    /** Random id of the browser tab's session; ties a visit's events together. */
    session: t.text().notNull(),
    value: t.integer(),
    /** Referrer host (first view of a session), clicked link, conversion name or vital name. */
    detail: t.text(),
    device: t.text().$type<"mobile" | "desktop">().notNull(),
    createdAt: t
      .integer({ mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
  }),
  (table) => [
    index("analytics_event_target_idx").on(table.type, table.targetKind, table.target, table.createdAt),
    index("analytics_event_created_at_idx").on(table.createdAt),
    index("analytics_event_visitor_created_at_idx").on(table.visitor, table.createdAt),
    check("analytics_event_type_chk", sql`${table.type} in ('view', 'read', 'time', 'click', 'conversion', 'vital', 'nav', 'action')`),
    check("analytics_event_kind_chk", sql`${table.targetKind} in ('post', 'project', 'page')`),
    check("analytics_event_device_chk", sql`${table.device} in ('mobile', 'desktop')`),
  ],
);
