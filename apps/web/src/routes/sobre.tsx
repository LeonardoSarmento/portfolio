import { createFileRoute } from "@tanstack/react-router";

import { AboutView } from "@/components/about-view";
import { projectsQueryOptions } from "@/lib/projects";

export const Route = createFileRoute("/sobre")({
  head: () => ({ meta: [{ title: "Sobre" }] }),
  // The featured works are on the page: loaded with it, so the server's HTML already has them.
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQueryOptions),
  component: AboutView,
});
