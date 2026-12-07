import { authorProcedure, publicProcedure, router } from "../core/trpc";
import { contactRouter } from "./contact";
import { messageRouter } from "./message";
import { postRouter } from "./post";

export const appRouter = router({
  contact: contactRouter,
  message: messageRouter,
  post: postRouter,
  healthCheck: publicProcedure.query(() => "OK"),
  privateData: authorProcedure.query(({ ctx }) => ({
    message: "This is private",
    user: ctx.session.user,
  })),
});

export type AppRouter = typeof appRouter;
