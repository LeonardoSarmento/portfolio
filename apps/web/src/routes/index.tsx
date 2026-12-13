import { createFileRoute } from "@tanstack/react-router";

import { createTranslate } from "@/i18n/translate";
import { AboutView } from "@/components/about/about-view";
import { listPostsOptions } from "@/lib/posts";
import { projectsQueryOptions } from "@/lib/projects";

// The front page is the About: who the author is first, the posts one click away (/posts).
export const Route = createFileRoute("/")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("pages.about") }] }),
  // The featured works are on the page: loaded with it, so the server's HTML already has them.
  loader: async ({ context }) => {
    // The latest posts are a bonus on this page: if the list is down, the page still opens.
    const [projects] = await Promise.all([
      context.queryClient.ensureQueryData(projectsQueryOptions),
      context.queryClient.ensureQueryData(listPostsOptions(context.trpc)).catch(() => undefined),
      // The GitHub numbers come with the page, so it is born with them (and does not swap the copy for them a moment later).
      // No retries and no toast: it is an extra, and a failing one (no table yet, GitHub down) must not hold the page back.
      context.queryClient.ensureQueryData({ ...context.trpc.about.github.queryOptions(), retry: false, meta: { silent: true } }).catch(() => undefined),
    ]);
    return projects;
  },
  component: AboutView,
});
