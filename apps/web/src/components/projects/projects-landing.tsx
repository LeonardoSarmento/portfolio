import { useQuery } from "@tanstack/react-query";

import { useT } from "@/i18n/react";
import { Intro, landingHeading, landingWrap } from "@/components/ui/landing-parts";
import { ProjectCard } from "@/components/projects/project-card";
import { projectsQueryOptions } from "@/lib/projects";

/** Projects: the whole portfolio as a grid of cards, the companion on top. */
export function ProjectsLanding() {
  const t = useT();
  const projects = useQuery(projectsQueryOptions).data ?? [];
  return (
    <div data-testid="empty-reading" className={landingWrap}>
      <Intro title={projects.length > 0 ? t("projects.intro", projects.length) : t("projects.introEmpty")} />
      {projects.length > 0 ? (
        <section aria-label={t("projects.all")}>
          <h2 className={landingHeading}>{t("projects.all")}</h2>
          <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
            {projects.map((project) => <ProjectCard key={project.slug} project={project} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
