import { authorProcedure, publicProcedure, router } from "../core/trpc";
import { aboutRouter } from "./about";
import { analyticsRouter } from "./analytics";
import { contactRouter } from "./contact";
import { instagramRouter } from "./instagram";
import { messageRouter } from "./message";
import { postRouter } from "./post";
import { settingsRouter } from "./settings";

export const appRouter = router({
  about: aboutRouter,
  analytics: analyticsRouter,
  contact: contactRouter,
  instagram: instagramRouter,
  message: messageRouter,
  post: postRouter,
  settings: settingsRouter,
  /** Who is asking, by the server's own policy (ADR 0016): the web draws author-only UI from this, never from "has a session". */
  me: publicProcedure.query(({ ctx }) => ({ author: ctx.isAuthor(ctx.session?.user) })),
  healthCheck: publicProcedure.query(() => "OK"),
  privateData: authorProcedure.query(({ ctx }) => ({
    message: "This is private",
    user: ctx.session.user,
  })),
});

export type AppRouter = typeof appRouter;
