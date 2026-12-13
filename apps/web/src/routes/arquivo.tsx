import { createFileRoute } from "@tanstack/react-router";

import { ArchiveView } from "@/components/posts/archive-view";
import { listPostsOptions } from "@/lib/posts";

export const Route = createFileRoute("/arquivo")({
  head: () => ({ meta: [{ title: "Arquivo · Leonardo Sarmento" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(listPostsOptions(context.trpc)),
  component: ArchiveView,
});
