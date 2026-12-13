import { createFileRoute } from "@tanstack/react-router";

import { createTranslate } from "@/i18n/translate";
import { ResumeView } from "@/components/about/resume-view";
import { projectsQueryOptions } from "@/lib/projects";

export const Route = createFileRoute("/curriculo")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("pages.resume") }] }),
  // The résumé lists the projects: loaded with the page, so the server's HTML already has the text.
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQueryOptions),
  component: ResumeView,
});
