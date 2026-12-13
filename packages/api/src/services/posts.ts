import type { Database } from "@portfolio/db";
import { attachment } from "@portfolio/db/schema/attachment";
import { post } from "@portfolio/db/schema/post";
import { and, eq, ne, sql } from "drizzle-orm";

import { POSTS_SEARCH } from "../schemas/post";
import type { PostInput, PostListInput } from "../schemas/post";
import { toPage } from "./paging";
import { pruneVersions, slugFree, snapshotVersion } from "./post-versions";

/** Length of the list preview, cut in SQL so list rows never carry whole bodies. */
const EXCERPT_LENGTH = 200;

const listColumns = {
  id: true,
  slug: true,
  subject: true,
  labels: true,
  status: true,
  publishedAt: true,
  updatedAt: true,
} as const;

/** Per list row: the cover's object key (null without one) and how many files it carries (cover and inline images not counted). */
const attachmentExtras = {
  coverKey: (t: { id: unknown }) =>
    sql<string | null>`(select ${attachment.key} from ${attachment} where ${attachment.postId} = ${t.id} and ${attachment.kind} = 'cover')`.as("cover_key"),
  attachmentCount: (t: { id: unknown }) =>
    sql<number>`(select count(*) from ${attachment} where ${attachment.postId} = ${t.id} and ${attachment.kind} = 'file')`.as("attachment_count"),
};

export type PostSummary = Awaited<ReturnType<typeof listPublished>>["items"][number];

/** Public: published posts, newest first, one capped page at a time. Drafts are filtered in SQL. */
export async function listPublished(db: Database, { limit, cursor }: PostListInput) {
  const rows = await db.query.post.findMany({
    columns: listColumns,
    extras: {
      excerpt: (t) => sql<string>`substr(${t.body}, 1, ${EXCERPT_LENGTH})`.as("excerpt"),
      ...attachmentExtras,
    },
    where: {
      status: "published",
      ...(cursor && {
        RAW: (t) => sql`(${t.publishedAt}, ${t.id}) < (${cursor.at}, ${cursor.id})`,
      }),
    },
    orderBy: { publishedAt: "desc", id: "desc" },
    limit: limit + 1,
  });
  return toPage(rows, limit, (row) => row.publishedAt);
}

/** The characters LIKE treats as wildcards, escaped (with "!") so a typed "50%" or "a_b" is searched literally. */
const escapeLike = (term: string) => term.replaceAll(/[!%_]/g, (char) => `!${char}`);

/**
 * Public: published posts whose subject, body or labels contain the term, newest first, at most
 * POSTS_SEARCH.hits. Each hit carries a snippet of the body around the first match. SQLite's LIKE
 * and lower() fold case for ASCII only, so "açao" does not find "AÇÃO": a known limit, not a bug.
 */
export async function searchPublished(db: Database, term: string) {
  const pattern = `%${escapeLike(term)}%`;
  return db.query.post.findMany({
    columns: listColumns,
    extras: {
      excerpt: (t) =>
        sql<string>`substr(${t.body}, max(1, instr(lower(${t.body}), lower(${term})) - 40), 160)`.as(
          "excerpt",
        ),
    },
    where: {
      status: "published",
      RAW: (t) =>
        sql`(${t.subject} like ${pattern} escape '!' or ${t.body} like ${pattern} escape '!' or exists (select 1 from json_each(${t.labels}) where value like ${pattern} escape '!'))`,
    },
    orderBy: { publishedAt: "desc", id: "desc" },
    limit: POSTS_SEARCH.hits,
  });
}

/** Public: one published post by slug, or null. A draft is indistinguishable from a missing post. */
export async function getPublishedBySlug(db: Database, slug: string) {
  const found = await db.query.post.findFirst({ where: { slug, status: "published" } });
  return found ?? null;
}

/** Author: every post, drafts included, most recently edited first, one capped page at a time. */
export async function listAll(db: Database, { limit, cursor }: PostListInput) {
  const rows = await db.query.post.findMany({
    columns: listColumns,
    extras: {
      excerpt: (t) => sql<string>`substr(${t.body}, 1, ${EXCERPT_LENGTH})`.as("excerpt"),
      ...attachmentExtras,
    },
    where: {
      ...(cursor && {
        RAW: (t) => sql`(${t.updatedAt}, ${t.id}) < (${cursor.at}, ${cursor.id})`,
      }),
    },
    orderBy: { updatedAt: "desc", id: "desc" },
    limit: limit + 1,
  });
  return toPage(rows, limit, (row) => row.updatedAt);
}

/** Author: how many posts are not published (drafts and anything else), counted in the database, not from a capped page. */
export async function countUnpublished(db: Database) {
  const [row] = await db.select({ total: sql<number>`count(*)` }).from(post).where(ne(post.status, "published"));
  return Number(row?.total ?? 0);
}

export async function getById(db: Database, id: string) {
  const found = await db.query.post.findFirst({ where: { id } });
  return found ?? null;
}

export type CreateResult = { ok: true; id: string } | { ok: false; reason: "slug_taken" };

/** New posts start as drafts. A taken slug is reported, not thrown (one atomic statement). */
export async function createPost(db: Database, input: PostInput): Promise<CreateResult> {
  const [row] = await db
    .insert(post)
    .values({ ...input, status: "draft" })
    .onConflictDoNothing({ target: post.slug })
    .returning({ id: post.id });
  return row ? { ok: true, id: row.id } : { ok: false, reason: "slug_taken" };
}

export type UpdateResult = { ok: true } | { ok: false; reason: "not_found" | "slug_taken" };

/**
 * Replaces the editable fields. The slug-collision check lives in the same UPDATE, so two
 * saves cannot both claim a slug between a read and a write (ADR 0033).
 */
export async function updatePost(
  db: Database,
  id: string,
  input: PostInput,
  now: Date = new Date(),
): Promise<UpdateResult> {
  // One batch (ADR 0033): the previous state becomes a version only if this save changes the content and applies.
  const [, updated] = await db.batch([
    snapshotVersion(db, id, input),
    db
      .update(post)
      .set({ ...input, updatedAt: now })
      .where(and(eq(post.id, id), slugFree(input.slug, id)))
      .returning({ id: post.id }),
    pruneVersions(db, id),
  ]);
  if ((updated as Array<{ id: string }>).length > 0) {
    return { ok: true };
  }
  // Only to pick the message: nothing is written here.
  const exists = await getById(db, id);
  return { ok: false, reason: exists ? "slug_taken" : "not_found" };
}

/** Publishes; the first publication date is kept if the post was published before. */
export async function publishPost(
  db: Database,
  id: string,
  now: Date = new Date(),
  firstPublishedAt: Date = now,
) {
  const rows = await db
    .update(post)
    .set({
      status: "published",
      publishedAt: sql`coalesce(${post.publishedAt}, ${firstPublishedAt.getTime()})`,
      updatedAt: now,
    })
    .where(eq(post.id, id))
    .returning({ id: post.id });
  return rows.length > 0;
}

export async function unpublishPost(db: Database, id: string, now: Date = new Date()) {
  const rows = await db
    .update(post)
    .set({ status: "draft", updatedAt: now })
    .where(and(eq(post.id, id), ne(post.status, "draft")))
    .returning({ id: post.id });
  if (rows.length > 0) {
    return true;
  }
  // Already a draft counts as success; a missing post does not.
  return (await getById(db, id)) !== null;
}

export async function deletePost(db: Database, id: string) {
  const rows = await db.delete(post).where(eq(post.id, id)).returning({ id: post.id });
  return rows.length > 0;
}
