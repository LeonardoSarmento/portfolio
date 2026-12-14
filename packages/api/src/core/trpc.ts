import { initTRPC, TRPCError } from "@trpc/server";

import type { Context } from "./context";
import { formatError } from "./errors";

// The only `initTRPC` call in the app (RPC1). `isDev` is explicit so it does not
// depend on `process.env.NODE_ENV` inside Workers.
const t = initTRPC.context<Context>().create({
  isDev: false,
  errorFormatter: formatError,
});

export const router = t.router;

export const publicProcedure = t.procedure;

/** Has a session (any account). */
export const protectedProcedure = publicProcedure.use(({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Authentication required" });
  }
  return next({ ctx: { session: ctx.session } });
});

/** Is the author: the only account allowed to write (ADR 0016, 0020, 0026). */
export const authorProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!ctx.isAuthor(ctx.session.user)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Author only" });
  }
  return next();
});
