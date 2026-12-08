import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SideNav } from "@/components/side-nav";
import { projectsQueryOptions } from "@/lib/projects";

export function ProjectsView({ children }: { children: ReactNode }) {
  const { data: projects } = useSuspenseQuery(projectsQueryOptions);
  // On phones the list and the reading pane are separate screens (H11).
  const reading = useParams({ strict: false }).slug !== undefined;
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)] overflow-hidden md:grid-cols-[var(--side-w,12rem)_22rem_1fr]">
      <div className="hidden md:block">
        <SideNav />
      </div>
      <ul className={`overflow-y-auto border-r ${reading ? "hidden md:block" : ""}`}>
        {projects.length === 0 ? (
          <li className="text-muted-foreground px-3 py-6 text-sm">Nenhum projeto ainda.</li>
        ) : (
          projects.map((project) => (
            <li key={project.slug} className="border-b">
              <Link
                to="/projetos/$slug"
                params={{ slug: project.slug }}
                className="hover:bg-muted data-[status=active]:bg-muted block px-3 py-3"
              >
                <div className="truncate text-sm font-semibold">{project.title}</div>
                <div className="text-muted-foreground line-clamp-2 text-xs">{project.summary}</div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {project.stack.slice(0, 4).map((tech) => (
                    <span key={tech} className="bg-muted rounded px-1.5 py-0.5 text-[11px]">
                      {tech}
                    </span>
                  ))}
                </div>
              </Link>
            </li>
          ))
        )}
      </ul>
      <main className={`overflow-y-auto p-4 md:p-8 ${reading ? "" : "hidden md:block"}`}>
        {reading ? (
          <Link to="/projetos" className="text-muted-foreground mb-4 block text-sm md:hidden">
            ← Projetos
          </Link>
        ) : null}
        {children}
      </main>
    </div>
  );
}
