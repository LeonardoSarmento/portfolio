import { createFileRoute, Outlet } from "@tanstack/react-router";

import { pageHead } from "@/lib/page-head";
import { ProjectsView } from "@/components/projects/projects-view";
import { projectsQueryOptions } from "@/lib/projects";

export const Route = createFileRoute("/projetos")({
  head: pageHead("pages.projects", "pages.projectsDescription"),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQueryOptions),
  component: () => (
    <ProjectsView>
      <Outlet />
    </ProjectsView>
  ),
});
