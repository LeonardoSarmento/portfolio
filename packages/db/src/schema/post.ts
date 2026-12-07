import { sql } from "drizzle-orm";
import { check, index, snakeCase, uniqueIndex } from "drizzle-orm/sqlite-core";

/** Blog posts written by the author. Public readers only ever see `published` ones. */
export const post = snakeCase.table(
  "post",
  (t) => ({
    id: t
      .text()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    /** URL segment (`/posts/<slug>`); unique and lowercase-kebab. */
    slug: t.text().notNull(),
    subject: t.text().notNull(),
    /** Markdown, never HTML (ADR 0006). Untrusted: rendered without raw HTML. */
    body: t.text().notNull(),
    /** Small closed list per post, so JSON in the row beats a join table for now. */
    labels: t
      .text({ mode: "json" })
      .$type<Array<string>>()
      .notNull()
      .default(sql`'[]'`),
    status: t.text().$type<"draft" | "published">().notNull().default("draft"),
    /** First publication time; kept when a post goes back to draft and is published again. */
    publishedAt: t.integer({ mode: "timestamp_ms" }),
    createdAt: t
      .integer({ mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
    updatedAt: t
      .integer({ mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .$onUpdate(() => new Date())
      .notNull(),
  }),
  (table) => [
    uniqueIndex("post_slug_uidx").on(table.slug),
    // The public list asks: published posts, newest first.
    index("post_status_published_at_idx").on(table.status, table.publishedAt, table.id),
    // The author's list: most recently edited first.
    index("post_updated_at_idx").on(table.updatedAt, table.id),
    check("post_status_chk", sql`${table.status} in ('draft', 'published')`),
    check("post_published_has_date_chk", sql`${table.status} = 'draft' or ${table.publishedAt} is not null`),
    check("post_slug_chk", sql`length(${table.slug}) between 1 and 80`),
    check("post_subject_chk", sql`length(${table.subject}) between 1 and 200`),
    check("post_body_chk", sql`length(${table.body}) <= 100000`),
  ],
);
