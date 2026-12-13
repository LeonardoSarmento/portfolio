import { createFileRoute, Outlet } from "@tanstack/react-router";

import { createTranslate } from "@/i18n/translate";
import { ProjectsView } from "@/components/projects/projects-view";
import { projectsQueryOptions } from "@/lib/projects";

export const Route = createFileRoute("/projetos")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("pages.projects") }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQueryOptions),
  component: () => (
    <ProjectsView>
      <Outlet />
    </ProjectsView>
  ),
});
