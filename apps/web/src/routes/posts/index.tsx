import { createFileRoute } from "@tanstack/react-router";

import { PostsLanding } from "@/components/posts/posts-landing";
import { Inbox } from "@/components/posts/inbox";
import { parseVista } from "@/lib/library";
import type { Vista } from "@/lib/library";
import { listPostsOptions, parseListSearch } from "@/lib/posts";
import type { ListSearch } from "@/lib/posts";

export const Route = createFileRoute("/posts/")({
  validateSearch: (s: Record<string, unknown>): ListSearch & { vista?: Vista } => ({
    ...parseListSearch(s),
    vista: parseVista(s.vista),
  }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(listPostsOptions(context.trpc)),
  component: Home,
});

function Home() {
  const { labels, de, ate, vista } = Route.useSearch();
  return (
    <Inbox labels={labels} de={de} ate={ate} vista={vista}>
      <PostsLanding />
    </Inbox>
  );
}
