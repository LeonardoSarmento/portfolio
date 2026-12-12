import { createFileRoute, Outlet } from "@tanstack/react-router";

import { ProjectsView } from "@/components/projects/projects-view";
import { projectsQueryOptions } from "@/lib/projects";

export const Route = createFileRoute("/projetos")({
  head: () => ({ meta: [{ title: "Projetos" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQueryOptions),
  component: () => (
    <ProjectsView>
      <Outlet />
    </ProjectsView>
  ),
});
