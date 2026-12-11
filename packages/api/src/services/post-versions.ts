import type { Database } from "@portfolio/db";
import { post } from "@portfolio/db/schema/post";
import { POST_VERSIONS_MAX, postVersion } from "@portfolio/db/schema/post-version";
import { and, desc, eq, type SQL, sql } from "drizzle-orm";

import type { PostCursor } from "../schemas/post";
import { toPage } from "./paging";

/**
 * "The slug is free": no other post has it. Every write that sets a post's slug carries this
 * guard inside the same statement (ADR 0033), so two saves cannot both claim it.
 */
export const slugFree = (slug: string, postId: string): SQL =>
  sql`not exists (select 1 from ${post} as other where other.slug = ${slug} and other.id <> ${postId})`;

/** The content a write is about to set. A version holds these four fields. */
export type VersionFields = { subject: string; body: string; labels: Array<string>; slug: string };

/**
 * Records the post's state before a change, as a new version. Runs as the first item of the batch
 * that writes the change, so the copy and the write succeed or fail together (ADR 0033). One
 * INSERT ... SELECT copies the row only when all of these hold:
 *   - the write really changes the content (a save with nothing new records nothing);
 *   - the row does not already equal the newest version (no duplicates in a row);
 *   - the new slug is free, so a write that will not apply leaves no trace.
 */
export function snapshotVersion(db: Database, postId: string, next: VersionFields) {
  const labelsJson = JSON.stringify(next.labels);
  return db.insert(postVersion).select(
    db
      .select({
        id: sql<string>`${crypto.randomUUID()}`.as("id"),
        postId: post.id,
        subject: post.subject,
        body: post.body,
        labelsJson: sql<string>`${post.labels}`.as("labels_json"),
        slug: post.slug,
        createdAt: sql<Date>`(cast(unixepoch('subsecond') * 1000 as integer))`.as("created_at"),
      })
      .from(post)
      .where(
        and(
          eq(post.id, postId),
          slugFree(next.slug, postId),
          sql`(
            ${post.subject} <> ${next.subject}
            or ${post.body} <> ${next.body}
            or ${post.labels} <> ${labelsJson}
            or ${post.slug} <> ${next.slug}
          )`,
          sql`not exists (
            select 1 from ${postVersion} as pv
            where pv.id = (
              select v.id from ${postVersion} as v
              where v.post_id = ${post.id}
              order by v.created_at desc, v.id desc
              limit 1
            )
            and pv.subject = ${post.subject}
            and pv.body = ${post.body}
            and pv.labels_json = ${post.labels}
            and pv.slug = ${post.slug}
          )`,
        ),
      ),
  );
}

/** Keeps the newest POST_VERSIONS_MAX versions of a post. Run after the snapshot, in the same batch. */
export function pruneVersions(db: Database, postId: string) {
  return db.delete(postVersion).where(
    sql`${postVersion.id} not in (
      select v.id from ${postVersion} as v
      where v.post_id = ${postId}
      order by v.created_at desc, v.id desc
      limit ${POST_VERSIONS_MAX}
    )`,
  );
}

const versionSummary = {
  id: postVersion.id,
  createdAt: postVersion.createdAt,
  subject: postVersion.subject,
  bodyLength: sql<number>`length(${postVersion.body})`.as("body_length"),
};

/** Author: versions of a post, newest first, one capped page at a time (keyset, like the posts list). */
export async function listVersions(
  db: Database,
  postId: string,
  { limit, cursor }: { limit: number; cursor?: PostCursor },
) {
  const rows = await db
    .select(versionSummary)
    .from(postVersion)
    .where(
      and(
        eq(postVersion.postId, postId),
        cursor
          ? sql`(${postVersion.createdAt}, ${postVersion.id}) < (${cursor.at}, ${cursor.id})`
          : undefined,
      ),
    )
    .orderBy(desc(postVersion.createdAt), desc(postVersion.id))
    .limit(limit + 1);
  return toPage(rows, limit, (row) => row.createdAt);
}

/** Author: one full version, only if it belongs to the given post. */
export async function getVersion(db: Database, postId: string, versionId: string) {
  const found = await db.query.postVersion.findFirst({
    where: { id: versionId, postId },
  });
  if (!found) {
    return null;
  }
  return {
    id: found.id,
    postId: found.postId,
    createdAt: found.createdAt,
    subject: found.subject,
    body: found.body,
    labels: JSON.parse(found.labelsJson) as Array<string>,
    slug: found.slug,
  };
}
