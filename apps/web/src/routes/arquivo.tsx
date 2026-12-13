import { createFileRoute } from "@tanstack/react-router";

import { createTranslate } from "@/i18n/translate";
import { ArchiveView } from "@/components/posts/archive-view";
import { listPostsOptions } from "@/lib/posts";

export const Route = createFileRoute("/arquivo")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("pages.archive") }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(listPostsOptions(context.trpc)),
  component: ArchiveView,
});
