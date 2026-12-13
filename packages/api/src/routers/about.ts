import { TRPCError } from "@trpc/server";

import type { Context } from "../core/context";
import { authorProcedure, publicProcedure, router } from "../core/trpc";
import { aboutPhotoAlt, aboutPhotoId, aboutPhotoMove } from "../schemas/about";
import { listPhotos, movePhoto, removePhoto, setAlt } from "../services/about-media";
import type { AboutPhotoRow } from "../services/about-media";
import { REFRESH_AFTER_MS, getGithub, syncGithub } from "../services/github";

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Foto não encontrada" });

/** What the web shows: the URL built from the object key, never the key itself. */
const view = (ctx: Pick<Context, "attachmentUrl">, row: AboutPhotoRow) => ({
  id: row.id,
  name: row.name,
  alt: row.alt,
  size: row.size,
  url: ctx.attachmentUrl(row.key),
});

export const aboutRouter = router({
  /** Public, read only: the last snapshot of the GitHub profile (null before the first sync). GitHub is never called from here. */
  github: publicProcedure.query(({ ctx }) => getGithub(ctx.db)),

  /** The author asks for a fresh snapshot now. Does nothing if the last one is younger than ten minutes (GitHub's limit is low). */
  refreshGithub: authorProcedure.mutation(async ({ ctx }) => {
    const result = await syncGithub(ctx.db, { onlyIfOlderThanMs: REFRESH_AFTER_MS, token: ctx.githubToken });
    if (!result.ok && result.reason === "failed") {
      throw new TRPCError({ code: "BAD_GATEWAY", message: "O GitHub não respondeu agora. Tente de novo em instantes." });
    }
    return { updated: result.ok } as const;
  }),

  /** Public: the photos of the About page, in order. */
  photos: publicProcedure.query(async ({ ctx }) => (await listPhotos(ctx.db)).map((row) => view(ctx, row))),

  updatePhoto: authorProcedure.input(aboutPhotoAlt).mutation(async ({ ctx, input }) => {
    if (!(await setAlt(ctx.db, input.id, input.alt))) {
      throw notFound();
    }
    return { ok: true as const };
  }),

  movePhoto: authorProcedure.input(aboutPhotoMove).mutation(async ({ ctx, input }) => {
    if (!(await movePhoto(ctx.db, input.id, input.direction))) {
      throw notFound();
    }
    return { ok: true as const };
  }),

  removePhoto: authorProcedure.input(aboutPhotoId).mutation(async ({ ctx, input }) => {
    if (!(await removePhoto(ctx.db, ctx.storage, input.id))) {
      throw notFound();
    }
    return { ok: true as const };
  }),
});
