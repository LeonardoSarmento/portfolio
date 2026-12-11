import { EmptyReading } from "@/components/empty-reading";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode } from "react";

import { MenuButton } from "@/components/mobile-nav";
import { AmbientBackground } from "@/components/ambient";
import { ICON, PathIcon } from "@/components/path-icon";
import { projectsQueryOptions } from "@/lib/projects";

const chip = (on: boolean) =>
  `rounded-full border px-2.5 py-[3px] text-xs ${on ? "border-signal text-signal-soft" : "border-line-3 text-soft"}`;

/** Design 04, left side: the list of projects as e-mail conversations. */
export function ProjectsView({ children }: { children: ReactNode }) {
  const { data: projects } = useSuspenseQuery(projectsQueryOptions);
  const reading = useParams({ strict: false }).slug !== undefined;
  const slug = useParams({ strict: false }).slug;
  // The stack is the project's label: the three most common technologies become the filter chips.
  const counts = projects.flatMap((p) => p.stack).reduce((m, t) => m.set(t, (m.get(t) ?? 0) + 1), new Map<string, number>());
  const tags = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => t);
  const [tag, setTag] = useState<string | undefined>();
  const shown = tag ? projects.filter((p) => p.stack.includes(tag)) : projects;

  return (
    <div className="font-ui flex h-full min-h-0 text-sm">
      <section aria-label="Lista de projetos" className={`border-line min-w-0 flex-none flex-col border-r md:flex md:w-[360px] ${reading ? "hidden" : "flex w-full"}`}>
        <header className="border-line flex items-center gap-2 border-b px-4 py-3.5">
          <span className="md:hidden"><MenuButton /></span>
          <h2 className="font-display m-0 flex-1 text-lg font-extrabold">Projetos</h2>
          <span className="text-dim text-xs">{projects.length} conversas</span>
        </header>
        <div className="no-scrollbar border-line flex gap-1.5 overflow-x-auto border-b px-4 py-2.5">
          <button type="button" onClick={() => setTag(undefined)} aria-pressed={!tag} className={chip(!tag)}>todos</button>
          {tags.map((t) => (
            <button key={t} type="button" onClick={() => setTag(tag === t ? undefined : t)} aria-pressed={tag === t} className={chip(tag === t)}>{t}</button>
          ))}
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {shown.length === 0 ? (
            <li className="text-dim px-4 py-6 text-sm">Nenhum projeto ainda.</li>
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
                    className={`border-line flex flex-col gap-1 border-b px-4 py-3.5 ${selected ? "bg-selected border-l-signal border-l-[3px]" : "hover:[@media(hover:hover)]:bg-row-hover"}`}
                  >
                    <div className="flex items-center gap-2">
                      <b className="min-w-0 flex-1 truncate font-semibold">{project.title}</b>
                      <span className="text-dim text-xs tabular-nums">{project.date.slice(0, 4)}</span>
                    </div>
                    <div className="min-w-0 truncate font-semibold">Estudo de caso</div>
                    <div className="text-dim line-clamp-2 text-xs leading-normal [overflow-wrap:anywhere]">{project.summary}</div>
                    <div className="text-dim mt-0.5 flex items-center gap-1.5 text-xs">
                      <PathIcon d={ICON.clip} size={14} strokeWidth={2} />3 anexos
                    </div>
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      </section>
      <main className={`relative isolate min-w-0 flex-1 flex-col overflow-y-auto md:flex ${reading ? "flex" : "hidden"}`}>
        <AmbientBackground />
        {reading ? (
          <Link to="/projetos" className="text-dim border-line block border-b px-4 py-3 text-sm md:hidden">← Projetos</Link>
        ) : (
          <EmptyReading kind="projeto" />
        )}
        {children}
      </main>
    </div>
  );
}
