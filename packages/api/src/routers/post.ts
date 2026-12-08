import { TRPCError } from "@trpc/server";

import { authorProcedure, publicProcedure, router } from "../core/trpc";
import {
  postId,
  postInput,
  postListInput,
  postPublishInput,
  postSearchInput,
  postSlug,
  postUpdateInput,
} from "../schemas/post";
import {
  createPost,
  deletePost,
  getById,
  getPublishedBySlug,
  listAll,
  listPublished,
  publishPost,
  searchPublished,
  unpublishPost,
  updatePost,
} from "../services/posts";

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Post não encontrado" });
const slugTaken = () =>
  new TRPCError({ code: "CONFLICT", message: "Já existe um post com esse endereço" });

export const postRouter = router({
  // ---- public: only published posts ----
  list: publicProcedure.input(postListInput).query(({ ctx, input }) => listPublished(ctx.db, input)),

  search: publicProcedure
    .input(postSearchInput)
    .query(({ ctx, input }) => searchPublished(ctx.db, input.term)),

  bySlug: publicProcedure.input(postSlug).query(async ({ ctx, input }) => {
    const found = await getPublishedBySlug(ctx.db, input.slug);
    if (!found) {
      throw notFound();
    }
    return found;
  }),

  // ---- author only ----
  adminList: authorProcedure.input(postListInput).query(({ ctx, input }) => listAll(ctx.db, input)),

  adminById: authorProcedure.input(postId).query(async ({ ctx, input }) => {
    const found = await getById(ctx.db, input.id);
    if (!found) {
      throw notFound();
    }
    return found;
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
    if (!(await deletePost(ctx.db, input.id))) {
      throw notFound();
    }
    return { ok: true as const };
  }),
});
