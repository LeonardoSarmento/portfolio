import { ProjectsLanding } from "@/components/projects/projects-landing";
import { useT } from "@/i18n/react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode } from "react";

import { MenuButton } from "@/components/layout/mobile-nav";
import { AmbientBackground } from "@/components/layout/ambient";
import { filterChip, filterRow } from "@/components/ui/filter-chip";
import { ListSearch } from "@/components/ui/list-search";
import { ProjectCover } from "@/components/projects/project-card";
import { projectsQueryOptions } from "@/lib/projects";

/** Design 04, left side: the list of projects as e-mail conversations. */
export function ProjectsView({ children }: { children: ReactNode }) {
  const t = useT();
  const { data: projects } = useSuspenseQuery(projectsQueryOptions);
  const reading = useParams({ strict: false }).slug !== undefined;
  const slug = useParams({ strict: false }).slug;
  // The stack is the project's label: the three most common technologies become the filter chips.
  const counts = projects.flatMap((p) => p.stack).reduce((m, t) => m.set(t, (m.get(t) ?? 0) + 1), new Map<string, number>());
  const tags = [...counts].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  const [tag, setTag] = useState<string | undefined>();
  const [term, setTerm] = useState("");
  const needle = term.trim().toLowerCase();
  const shown = projects.filter(
    (p) => (!tag || p.stack.includes(tag)) && (!needle || `${p.title} ${p.summary} ${p.stack.join(" ")}`.toLowerCase().includes(needle)),
  );
  const filtered = Boolean(tag) || needle !== "";

  return (
    <main className="font-ui flex h-full min-h-0 text-sm">
      <section aria-label={t("projects.list")} className={`border-line min-w-0 flex-none flex-col border-r md:flex md:w-[360px] ${reading ? "hidden" : "flex w-full"}`}>
        <header className="border-line flex items-center gap-2 border-b px-4 py-3.5">
          <span className="md:hidden"><MenuButton /></span>
          <h2 className="font-display m-0 flex-1 text-lg font-extrabold">{t("nav.projects")}</h2>
          <span className="text-dim text-xs" aria-live="polite">{t("projects.countOf", shown.length, projects.length, Boolean(filtered))}</span>
        </header>
        <div className="px-4 pt-2.5">
          <ListSearch term={term} onTermChange={setTerm} placeholder={t("projects.searchPlaceholder")} />
        </div>
        <div className={filterRow}>
          <button type="button" onClick={() => setTag(undefined)} aria-pressed={!tag} className={filterChip(!tag)}>{t("projects.allTags")}</button>
          {tags.map((name) => (
            <button key={name} type="button" onClick={() => setTag(tag === name ? undefined : name)} aria-pressed={tag === name} className={filterChip(tag === name)}>{name}</button>
          ))}
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {shown.length === 0 ? (
            <li className="text-dim px-4 py-6 text-sm">{filtered ? t("projects.noneFiltered") : t("projects.none")}</li>
          ) : (
            shown.map((project) => {
              const selected = project.slug === slug;
              return (
                <li key={project.slug}>
                  <Link
                    to="/projetos/$slug"
                    params={{ slug: project.slug }}
                    search={{}}
                    aria-current={selected ? "page" : undefined}
                    className={`border-line flex gap-3 border-b px-4 py-3.5 ${selected ? "bg-selected border-l-signal border-l-[3px]" : "hover:[@media(hover:hover)]:bg-row-hover"}`}
                  >
                    <ProjectCover project={project} className="size-[52px] flex-none rounded-lg" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <b className="min-w-0 flex-1 truncate font-semibold">{project.title}</b>
                        <span className="text-dim text-xs tabular-nums">{project.date.slice(0, 4)}</span>
                      </div>
                      <div className="text-dim line-clamp-2 text-xs leading-normal [overflow-wrap:anywhere]">{project.summary}</div>
                      {project.stack.length > 0 ? <div className="text-faint truncate text-[11px]">{project.stack.join(" · ")}</div> : null}
                    </div>
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      </section>
      <div className={`relative isolate min-w-0 flex-1 flex-col overflow-y-auto md:flex ${reading ? "flex" : "hidden"}`}>
        <AmbientBackground />
        {reading ? (
          <Link to="/projetos" className="text-dim border-line block border-b px-4 py-3 text-sm md:hidden">{t("projects.backToProjects")}</Link>
        ) : (
          <ProjectsLanding />
        )}
        {children}
      </div>
    </main>
  );
}
