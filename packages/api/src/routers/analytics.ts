import { authorProcedure, publicProcedure, router } from "../core/trpc";
import { analyticsRange, trackInput } from "../schemas/analytics";
import { overview, recordEvent } from "../services/analytics";

export const analyticsRouter = router({
  /**
   * Public: visitors have no account. The author's own visits are not counted, and a client that reports
   * too much is dropped silently: the script never shows an error to a reader.
   */
  track: publicProcedure.input(trackInput).mutation(async ({ ctx, input }) => {
    if (ctx.isAuthor(ctx.session?.user)) {
      return { ok: true as const };
    }
    await recordEvent(ctx.db, input, ctx.clientHash);
    return { ok: true as const };
  }),

  /** The author's numbers (ADR 0016: author only). */
  overview: authorProcedure
    .input(analyticsRange)
    .query(({ ctx, input }) => overview(ctx.db, input.days)),
});
