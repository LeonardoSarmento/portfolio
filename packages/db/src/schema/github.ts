import { snakeCase } from "drizzle-orm/sqlite-core";

/** The one row of `github_snapshot`. */
export const GITHUB_SNAPSHOT_ID = "main";

/**
 * What the author's public GitHub profile shows, written only by the server's sync (cron, or the author's
 * "refresh"). The public route reads this row and never calls GitHub, so a visitor can neither spend GitHub's
 * request limit nor slow the page down when GitHub is slow. `data` is JSON the service made and validated.
 */
export const githubSnapshot = snakeCase.table("github_snapshot", (t) => ({
  id: t.text().primaryKey(),
  data: t.text({ mode: "json" }).$type<Record<string, unknown>>().notNull(),
  /** Last successful sync. */
  syncedAt: t.integer({ mode: "timestamp_ms" }).notNull(),
}));
