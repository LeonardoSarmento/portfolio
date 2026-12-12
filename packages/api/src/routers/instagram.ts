import { publicProcedure, router } from "../core/trpc";
import { listFeed } from "../services/instagram";

export const instagramRouter = router({
  /** Public, read only: the cached latest posts. The token never leaves the server. */
  feed: publicProcedure.query(async ({ ctx }) =>
    (await listFeed(ctx.db)).map((post) => ({
      id: post.id,
      imageUrl: post.imageUrl,
      permalink: post.permalink,
      caption: post.caption,
      isVideo: post.mediaType === "VIDEO",
      postedAt: post.postedAt.toISOString(),
    })),
  ),
});
