import { createFileRoute } from "@tanstack/react-router";

import { ResumeView } from "@/components/about/resume-view";
import { projectsQueryOptions } from "@/lib/projects";

export const Route = createFileRoute("/curriculo")({
  head: () => ({ meta: [{ title: "Currículo" }] }),
  // The résumé lists the projects: loaded with the page, so the server's HTML already has the text.
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQueryOptions),
  component: ResumeView,
});
