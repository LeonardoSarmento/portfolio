import { TRPCError } from "@trpc/server";

import type { Context } from "../core/context";
import { authorProcedure, publicProcedure, router } from "../core/trpc";
import {
  postId,
  postInput,
  postListInput,
  postPublishInput,
  postSearchInput,
  postSlug,
  postUpdateInput,
  postVersionRef,
  postVersionsInput,
} from "../schemas/post";
import { coverKey, keysOfPost, listAttachments } from "../services/attachments";
import {
  createPost,
  deletePost,
  getById,
  getPublishedBySlug,
  countUnpublished,
  listAll,
  listPublished,
  publishPost,
  searchPublished,
  unpublishPost,
  updatePost,
} from "../services/posts";
import { getVersion, listVersions } from "../services/post-versions";

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Post não encontrado" });
const versionNotFound = () =>
  new TRPCError({ code: "NOT_FOUND", message: "Versão não encontrada" });
const slugTaken = () =>
  new TRPCError({ code: "CONFLICT", message: "Já existe um post com esse endereço" });

/** What the web shows for one attachment: never the object key, only the URL built from it. */
const attachmentView = (ctx: Pick<Context, "attachmentUrl">, row: Awaited<ReturnType<typeof listAttachments>>[number]) => ({
  id: row.id,
  name: row.name,
  size: row.size,
  contentType: row.contentType,
  kind: row.kind,
  url: ctx.attachmentUrl(row.key),
});

/** A list page for the web: the cover's object key becomes its URL, so keys never leave the server. */
const withCoverUrl = <T extends { coverKey: string | null }, C>(
  ctx: Pick<Context, "attachmentUrl">,
  page: { items: Array<T>; nextCursor: C },
) => ({
  ...page,
  items: page.items.map(({ coverKey: key, ...rest }) => ({
    ...rest,
    cover: key ? ctx.attachmentUrl(key) : null,
  })),
});

export const postRouter = router({
  // ---- public: only published posts ----
  list: publicProcedure
    .input(postListInput)
    .query(async ({ ctx, input }) => withCoverUrl(ctx, await listPublished(ctx.db, input))),

  search: publicProcedure
    .input(postSearchInput)
    .query(({ ctx, input }) => searchPublished(ctx.db, input.term)),

  bySlug: publicProcedure.input(postSlug).query(async ({ ctx, input }) => {
    const found = await getPublishedBySlug(ctx.db, input.slug);
    if (!found) {
      throw notFound();
    }
    // The cover is optional (null): the post contract is unchanged for clients that ignore it.
    const cover = await coverKey(ctx.db, found.id);
    return { ...found, cover: cover ? ctx.attachmentUrl(cover) : null };
  }),

  attachments: publicProcedure.input(postSlug).query(async ({ ctx, input }) => {
    const found = await getPublishedBySlug(ctx.db, input.slug);
    if (!found) {
      throw notFound();
    }
    const rows = await listAttachments(ctx.db, found.id);
    return rows.map((row) => attachmentView(ctx, row));
  }),

  // ---- author only ----
  adminList: authorProcedure
    .input(postListInput)
    .query(async ({ ctx, input }) => withCoverUrl(ctx, await listAll(ctx.db, input))),

  /** Author: the number of drafts for the sidebar, exact however many there are. */
  draftCount: authorProcedure.query(({ ctx }) => countUnpublished(ctx.db)),

  adminById: authorProcedure.input(postId).query(async ({ ctx, input }) => {
    const found = await getById(ctx.db, input.id);
    if (!found) {
      throw notFound();
    }
    return found;
  }),

  adminAttachments: authorProcedure.input(postId).query(async ({ ctx, input }) => {
    if (!(await getById(ctx.db, input.id))) {
      throw notFound();
    }
    const rows = await listAttachments(ctx.db, input.id);
    return rows.map((row) => attachmentView(ctx, row));
  }),

  create: authorProcedure.input(postInput).mutation(async ({ ctx, input }) => {
    const result = await createPost(ctx.db, input);
    if (!result.ok) {
      throw slugTaken();
    }
    return { id: result.id };
  }),

  update: authorProcedure.input(postUpdateInput).mutation(async ({ ctx, input }) => {
    const { id, ...fields } = input;
    const result = await updatePost(ctx.db, id, fields);
    if (!result.ok) {
      throw result.reason === "slug_taken" ? slugTaken() : notFound();
    }
    return { ok: true as const };
  }),

  publish: authorProcedure.input(postPublishInput).mutation(async ({ ctx, input }) => {
    const first = input.at ? new Date(input.at) : undefined;
    if (!(await publishPost(ctx.db, input.id, new Date(), first))) {
      throw notFound();
    }
    return { ok: true as const };
  }),

  unpublish: authorProcedure.input(postId).mutation(async ({ ctx, input }) => {
    if (!(await unpublishPost(ctx.db, input.id))) {
      throw notFound();
    }
    return { ok: true as const };
  }),

  delete: authorProcedure.input(postId).mutation(async ({ ctx, input }) => {
    // Rows cascade with the post; the R2 objects do not, so they go first. If one fails, the post
    // is still there and the call can be retried.
    for (const key of await keysOfPost(ctx.db, input.id)) {
      await ctx.storage.delete(key);
    }
    if (!(await deletePost(ctx.db, input.id))) {
      throw notFound();
    }
    return { ok: true as const };
  }),

  // ---- author only: version history (every write that changes content keeps the previous state) ----
  versions: authorProcedure.input(postVersionsInput).query(async ({ ctx, input }) => {
    if (!(await getById(ctx.db, input.id))) {
      throw notFound();
    }
    return listVersions(ctx.db, input.id, { limit: input.limit, cursor: input.cursor });
  }),

  version: authorProcedure.input(postVersionRef).query(async ({ ctx, input }) => {
    const found = await getVersion(ctx.db, input.postId, input.id);
    if (!found) {
      throw versionNotFound();
    }
    return found;
  }),

  restoreVersion: authorProcedure.input(postVersionRef).mutation(async ({ ctx, input }) => {
    const found = await getVersion(ctx.db, input.postId, input.id);
    if (!found) {
      throw versionNotFound();
    }
    // Same write path as an edit, so the current state is recorded as a version first.
    const result = await updatePost(ctx.db, input.postId, {
      slug: found.slug,
      subject: found.subject,
      body: found.body,
      labels: found.labels,
    });
    if (!result.ok) {
      throw result.reason === "slug_taken" ? slugTaken() : notFound();
    }
    return { ok: true as const };
  }),
});
