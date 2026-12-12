import { createFileRoute } from "@tanstack/react-router";

import { AboutView } from "@/components/about/about-view";
import { listPostsOptions } from "@/lib/posts";
import { projectsQueryOptions } from "@/lib/projects";

// The front page is the About: who the author is first, the posts one click away (/posts).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Leonardo Sarmento · Desenvolvedor de Software" }] }),
  // The featured works are on the page: loaded with it, so the server's HTML already has them.
  loader: async ({ context }) => {
    // The latest posts are a bonus on this page: if the list is down, the page still opens.
    const [projects] = await Promise.all([
      context.queryClient.ensureQueryData(projectsQueryOptions),
      context.queryClient.ensureQueryData(listPostsOptions(context.trpc)).catch(() => undefined),
    ]);
    return projects;
  },
  component: AboutView,
});
