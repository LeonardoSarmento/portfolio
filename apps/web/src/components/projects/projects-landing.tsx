import { useQuery } from "@tanstack/react-query";

import { Intro, landingHeading, landingWrap } from "@/components/ui/landing-parts";
import { ProjectCard } from "@/components/projects/project-card";
import { projectsQueryOptions } from "@/lib/projects";

/** Projects: the whole portfolio as a grid of cards, the companion on top. */
export function ProjectsLanding() {
  const projects = useQuery(projectsQueryOptions).data ?? [];
  return (
    <div data-testid="empty-reading" className={landingWrap}>
      <Intro title={projects.length > 0 ? `Cada um dos ${projects.length} projetos tem uma história por trás. Escolha um para ver o resultado.` : "Os projetos ainda estão chegando."} />
      {projects.length > 0 ? (
        <section aria-label="Todos os projetos">
          <h2 className={landingHeading}>Todos os projetos</h2>
          <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
            {projects.map((project) => <ProjectCard key={project.slug} project={project} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
