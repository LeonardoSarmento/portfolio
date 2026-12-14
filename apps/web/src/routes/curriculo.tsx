import { createFileRoute } from "@tanstack/react-router";

import { pageHead } from "@/lib/page-head";
import { ResumeView } from "@/components/about/resume-view";
import { projectsQueryOptions } from "@/lib/projects";

export const Route = createFileRoute("/curriculo")({
  head: pageHead("pages.resume", "pages.resumeDescription"),
  // The résumé lists the projects: loaded with the page, so the server's HTML already has the text.
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQueryOptions),
  component: ResumeView,
});
