import { createFileRoute } from "@tanstack/react-router";

import { AboutView } from "@/components/about-view";
import { projectsQueryOptions } from "@/lib/projects";

// The front page is the About: who the author is first, the posts one click away (/posts).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Leonardo Sarmento · Desenvolvedor de Software" }] }),
  // The featured works are on the page: loaded with it, so the server's HTML already has them.
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQueryOptions),
  component: AboutView,
});
