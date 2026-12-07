import { authorProcedure, publicProcedure, router } from "../core/trpc";
import { contactRouter } from "./contact";

export const appRouter = router({
  contact: contactRouter,
  healthCheck: publicProcedure.query(() => "OK"),
  privateData: authorProcedure.query(({ ctx }) => ({
    message: "This is private",
    user: ctx.session.user,
  })),
});

export type AppRouter = typeof appRouter;
