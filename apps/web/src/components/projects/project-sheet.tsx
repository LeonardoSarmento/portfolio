import { Button } from "@portfolio/ui/components/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@portfolio/ui/components/sheet";
import { XIcon } from "@phosphor-icons/react";

import { ProjectCover } from "@/components/projects/project-card";
import type { Project } from "@/lib/projects";

const label = "text-faint mb-2 block text-[11px] font-semibold tracking-[0.08em] uppercase";
const action = "border-line-2 text-foreground inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-3.5 text-[13px] active:scale-[0.97]";

/**
 * The quick sheet of a project (design 10): a 460 px side panel over the reading, closed with Esc,
 * the backdrop or the button. It shows only what the project says (cover, year, role, client, status, stack and its
 * links): a fact the project does not state is left out, never filled with a placeholder. `open` lives in the URL (?ficha) so the browser's
 * Back closes it and the state can be linked; the route decides how closing touches the history.
 */
export function ProjectSheet({ project, open, onOpenChange }: { project: Project; open: boolean; onOpenChange: (open: boolean) => void }) {
  const year = project.date.slice(0, 4);
  // Only what the project states. A project with a demo is on the air; without one, nothing is claimed about its state.
  const status = project.status ?? (project.demo ? "No ar" : undefined);
  const facts: Array<[string, string]> = [
    ...(project.role ? [["Papel", project.role] as [string, string]] : []),
    ...(year ? [["Ano", year] as [string, string]] : []),
    ...(project.client ? [["Cliente", project.client] as [string, string]] : []),
    ...(status ? [["Status", status] as [string, string]] : []),
  ];
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent showCloseButton={false} className="font-ui gap-0 border-l-[#2a2a2a] bg-[#111111] p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[460px]">
        <SheetHeader className="flex-row items-start gap-3 border-b border-b-[#222] p-0 px-[22px] pt-5 pb-4">
          <div className="min-w-0 flex-1">
            <p className="text-dim mb-1 text-xs">Projeto{year ? ` · ${year}` : ""}</p>
            <SheetTitle className="font-display m-0 text-xl leading-tight font-extrabold text-balance">{project.title}</SheetTitle>
            <SheetDescription className="text-dim mt-1.5 text-[13px] leading-normal">Ficha rápida do projeto. O estudo de caso completo continua na leitura.</SheetDescription>
          </div>
          <SheetClose render={<Button variant="ghost" size="icon" className="border-line-2 text-soft size-9 flex-none rounded-[10px] border" />}>
            <XIcon size={16} aria-hidden="true" />
            <span className="sr-only">Fechar</span>
          </SheetClose>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-[22px] overflow-y-auto px-[22px] py-5">
          <ProjectCover project={project} className="aspect-[16/9] w-full flex-none rounded-xl" />

          <section aria-labelledby="ficha-label">
            <span id="ficha-label" className={label}>Ficha</span>
            <dl className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-[13px]">
              {facts.map(([term, value]) => (
                <div key={term} className="contents">
                  <dt className="text-dim">{term}</dt>
                  <dd className="m-0 flex items-center gap-1.5">{term === "Status" ? <span className="bg-signal size-2 flex-none rounded-full" aria-hidden="true" /> : null}{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {project.stack.length > 0 ? (
            <section aria-labelledby="stack-label">
              <span id="stack-label" className={label}>Stack</span>
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {project.stack.map((tech) => (
                  <li key={tech} className="border-line-2 text-soft rounded-full border px-2.5 py-0.5 text-xs whitespace-nowrap">{tech}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <footer className="flex gap-2.5 border-t border-t-[#222] bg-side px-[22px] pt-3.5 pb-[calc(1.125rem+env(safe-area-inset-bottom,0px))]">
          <SheetClose className="bg-cta flex h-10 min-w-max flex-1 items-center justify-center rounded-[10px] px-3 text-[13px] font-semibold whitespace-nowrap text-white active:scale-[0.97]">Ler estudo de caso</SheetClose>
          {project.demo ? <a href={project.demo} target="_blank" rel="noopener noreferrer" className={action}>Demo ↗</a> : null}
          {project.repo ? <a href={project.repo} target="_blank" rel="noopener noreferrer" className={action}>GitHub ↗</a> : null}
        </footer>
      </SheetContent>
    </Sheet>
  );
}
