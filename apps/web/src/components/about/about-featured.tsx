import { Link } from "@tanstack/react-router";

import { section } from "@/components/about/about-styles";
import { ProjectCard } from "@/components/projects/project-card";
import type { Project } from "@/lib/projects";

export function AboutFeatured({ projects }: { projects: Array<Project> }) {
  return (
    <section id="destaques" className="scroll-mt-6" aria-label="Trabalhos em destaque">
      <div className="mb-4 flex items-baseline">
        <h2 className={`${section} mb-0 flex-1`}>Trabalhos em destaque</h2>
        <Link to="/projetos" className="text-signal-soft text-[13px] hover:underline">Ver todos</Link>
      </div>
      <div className="grid gap-4 @xl:grid-cols-2">
        {projects.map((project) => <ProjectCard key={project.slug} project={project} />)}
      </div>
    </section>
  );
}
