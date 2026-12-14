import { sql } from "drizzle-orm";
import { check, index, snakeCase } from "drizzle-orm/sqlite-core";

import { post } from "./post";

/** How many versions each post keeps (oldest are pruned in the same batch as the write). */
export const POST_VERSIONS_MAX = 50;

/**
 * Earlier states of a post's content, recorded inside the same batch as each author change that
 * alters subject, body, labels or slug (packages/api/src/services/post-versions.ts). Labels stay
 * as the JSON text the post row already holds, so a version is a plain copy.
 */
export const postVersion = snakeCase.table(
  "post_version",
  (t) => ({
    id: t
      .text()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    postId: t
      .text()
      .notNull()
      .references(() => post.id, { onDelete: "cascade" }),
    subject: t.text().notNull(),
    body: t.text().notNull(),
    labelsJson: t.text().notNull(),
    slug: t.text().notNull(),
    createdAt: t
      .integer({ mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
  }),
  (table) => [
    index("post_version_post_id_created_at_idx").on(table.postId, table.createdAt),
    check("post_version_subject_chk", sql`length(${table.subject}) between 1 and 200`),
    check("post_version_body_chk", sql`length(${table.body}) <= 100000`),
  ],
);
