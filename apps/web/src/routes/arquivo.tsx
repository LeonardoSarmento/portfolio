import { createFileRoute } from "@tanstack/react-router";

import { pageHead } from "@/lib/page-head";
import { ArchiveView } from "@/components/posts/archive-view";
import { listPostsOptions } from "@/lib/posts";

export const Route = createFileRoute("/arquivo")({
  head: pageHead("pages.archive", "pages.archiveDescription"),
  loader: ({ context }) => context.queryClient.ensureQueryData(listPostsOptions(context.trpc)),
  component: ArchiveView,
});
