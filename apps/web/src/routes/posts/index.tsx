import { createFileRoute, useSearch } from "@tanstack/react-router";

import { PostsLanding } from "@/components/posts/posts-landing";
import { Inbox } from "@/components/posts/inbox";
import { pageHead } from "@/lib/page-head";
import { parseVista } from "@/lib/library";
import type { Vista } from "@/lib/library";
import { listPostsOptions, parseListSearch } from "@/lib/posts";
import type { ListSearch } from "@/lib/posts";

export const Route = createFileRoute("/posts/")({
  validateSearch: (s: Record<string, unknown>): ListSearch & { vista?: Vista } => ({
    ...parseListSearch(s),
    vista: parseVista(s.vista),
  }),
  head: pageHead("nav.posts", "pages.postsDescription"),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(listPostsOptions(context.trpc)),
  component: Home,
});

function Home() {
  // While the router is leaving this page for one that is still loading, this page's match is already gone: the strict
  // `Route.use*` hooks would throw (React recovers, but the console fills with errors). Render nothing for that moment.
  const search = useSearch({ from: "/posts/", shouldThrow: false });
  if (!search) {return null;}
  const { labels, de, ate, vista } = search;
  return (
    <Inbox labels={labels} de={de} ate={ate} vista={vista}>
      <PostsLanding />
    </Inbox>
  );
}
