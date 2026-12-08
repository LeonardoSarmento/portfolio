import { Button } from "@portfolio/ui/components/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@portfolio/ui/components/sheet";
import { XIcon } from "@phosphor-icons/react";

import type { Project } from "@/lib/projects";

const label = "text-muted-foreground mb-2 block text-[11px] font-semibold tracking-wider uppercase";
const action = "inline-flex h-11 items-center justify-center rounded-[10px] border px-3.5 text-sm";

/**
 * The quick sheet of a project (prototype 10): a side panel over the reading, closed with Esc, the
 * backdrop or the button, so a visitor can check the facts without leaving the page. It only shows
 * what the project says; there are no placeholder rows, cover or metrics for data that is not real.
 * `open` lives in the URL (?ficha) so the browser's Back closes it and the state can be linked;
 * the route decides how closing touches the history.
 */
export function ProjectSheet({
  project,
  open,
  onOpenChange,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const year = project.date.slice(0, 4);
  const facts = [
    ["Papel", project.role],
    ["Cliente", project.client],
    ["Ano", year],
    ["Status", project.status],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent showCloseButton={false} className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[460px]">
        <SheetClose render={<Button variant="ghost" size="icon" className="absolute top-2 right-2 size-11" />}>
          <XIcon size={18} aria-hidden="true" />
          <span className="sr-only">Fechar</span>
        </SheetClose>
        <SheetHeader className="gap-1 border-b px-5.5 pt-5 pb-4">
          <p className="text-muted-foreground text-xs">Projeto{year ? ` · ${year}` : ""}</p>
          <SheetTitle className="font-heading pr-10 text-xl leading-tight font-extrabold text-balance">
            {project.title}
          </SheetTitle>
          <SheetDescription className="text-sm">
            Ficha rápida do projeto. O estudo de caso completo continua na leitura.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5.5 overflow-y-auto px-5.5 py-5">
          {project.summary ? <p className="text-sm leading-relaxed">{project.summary}</p> : null}

          {facts.length > 0 ? (
            <section aria-labelledby="ficha-label">
              <span id="ficha-label" className={label}>Ficha</span>
              <dl className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-[13px]">
                {facts.map(([name, value]) => (
                  <div key={name} className="contents">
                    <dt className="text-muted-foreground">{name}</dt>
                    <dd className="min-w-0 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {project.stack.length > 0 ? (
            <section aria-labelledby="stack-label">
              <span id="stack-label" className={label}>Stack</span>
              <ul className="flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <li key={tech} className="rounded-full border px-2.5 py-0.5 text-xs">
                    {tech}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <SheetFooter className="flex-row flex-wrap gap-2.5 border-t px-5.5 pt-3.5 pb-[calc(1.125rem+env(safe-area-inset-bottom,0px))]">
          {/* The case study is the page behind the sheet: this closes the sheet through the same path as Esc. */}
          <SheetClose className="bg-primary text-primary-foreground inline-flex h-11 min-w-max flex-1 items-center justify-center rounded-[10px] px-3 text-sm font-semibold whitespace-nowrap">
            Ler estudo de caso
          </SheetClose>
          {project.demo ? (
            <a href={project.demo} target="_blank" rel="noopener noreferrer" className={action}>
              Demo ↗
            </a>
          ) : null}
          {project.repo ? (
            <a href={project.repo} target="_blank" rel="noopener noreferrer" className={action}>
              GitHub ↗
            </a>
          ) : null}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
