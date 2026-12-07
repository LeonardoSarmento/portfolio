import { publicProcedure, authorProcedure, router } from "../core/trpc";

export const appRouter = router({
  healthCheck: publicProcedure.query(() => "OK"),
  privateData: authorProcedure.query(({ ctx }) => ({
    message: "This is private",
    user: ctx.session.user,
  })),
});

export type AppRouter = typeof appRouter;
