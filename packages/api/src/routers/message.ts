import { TRPCError } from "@trpc/server";

import { authorProcedure, router } from "../core/trpc";
import { messageId, messageListInput, messageReadInput } from "../schemas/message";
import {
  countUnread,
  deleteMessage,
  getMessage,
  listMessages,
  setRead,
} from "../services/messages";

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Mensagem não encontrada" });

/** The inbox: every procedure is author-only (ADR 0016); visitors only send, through `contact`. */
export const messageRouter = router({
  list: authorProcedure
    .input(messageListInput)
    .query(({ ctx, input }) => listMessages(ctx.db, input)),

  unreadCount: authorProcedure.query(({ ctx }) => countUnread(ctx.db)),

  byId: authorProcedure.input(messageId).query(async ({ ctx, input }) => {
    const found = await getMessage(ctx.db, input.id);
    if (!found) {
      throw notFound();
    }
    return found;
  }),

  setRead: authorProcedure.input(messageReadInput).mutation(async ({ ctx, input }) => {
    if (!(await setRead(ctx.db, input.id, input.read))) {
      throw notFound();
    }
    return { ok: true as const };
  }),

  delete: authorProcedure.input(messageId).mutation(async ({ ctx, input }) => {
    if (!(await deleteMessage(ctx.db, input.id))) {
      throw notFound();
    }
    return { ok: true as const };
  }),
});
