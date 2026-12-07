import { TRPCError } from "@trpc/server";

import { publicProcedure, router } from "../core/trpc";
import { contactInput } from "../schemas/message";
import { sendMessage } from "../services/messages";

export const contactRouter = router({
  /** Public: visitors have no account (ADR 0020). Thin procedure; the rule lives in the service. */
  send: publicProcedure.input(contactInput).mutation(async ({ ctx, input }) => {
    // Honeypot filled: pretend it worked so bots do not learn anything.
    if (input.website) {
      return { ok: true as const };
    }

    const { website: _website, ...fields } = input;
    const result = await sendMessage(ctx.db, fields, ctx.clientHash);
    if (result === "rate_limited") {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: "Muitas mensagens em pouco tempo. Tente de novo mais tarde.",
      });
    }
    return { ok: true as const };
  }),
});
