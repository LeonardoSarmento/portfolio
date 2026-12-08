import { Button } from "@portfolio/ui/components/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@portfolio/ui/components/sheet";
import { XIcon } from "@phosphor-icons/react";

import type { Project } from "@/lib/projects";

const label = "text-faint mb-2 block text-[11px] font-semibold tracking-[0.08em] uppercase";
const action = "border-line-2 text-foreground inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-3.5 text-[13px] active:scale-[0.97]";

/** Placeholder text of the design for a fact the project does not state: shown, never hidden. */
const orPlaceholder = (value: string | undefined, placeholder: string) => value ?? <span className="text-dim">{placeholder}</span>;

/**
 * The quick sheet of a project (design 10): a 460 px side panel over the reading, closed with Esc,
 * the backdrop or the button. Cover, period, client, status, results and attachments are simulated
 * placeholders until the projects have that data. `open` lives in the URL (?ficha) so the browser's
 * Back closes it and the state can be linked; the route decides how closing touches the history.
 */
export function ProjectSheet({ project, open, onOpenChange }: { project: Project; open: boolean; onOpenChange: (open: boolean) => void }) {
  const year = project.date.slice(0, 4);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent showCloseButton={false} className="font-ui gap-0 border-l-[#2a2a2a] bg-[#111111] p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[460px]">
        <SheetHeader className="flex-row items-start gap-3 border-b border-b-[#222] p-0 px-[22px] pt-5 pb-4">
          <div className="min-w-0 flex-1">
            <p className="text-dim mb-1 text-xs">Projeto · {year || "[ANO]"}</p>
            <SheetTitle className="font-display m-0 text-xl leading-tight font-extrabold text-balance">{project.title}</SheetTitle>
            <SheetDescription className="text-dim mt-1.5 text-[13px] leading-normal">Ficha rápida do projeto. O estudo de caso completo continua na leitura.</SheetDescription>
          </div>
          <SheetClose render={<Button variant="ghost" size="icon" className="border-line-2 text-soft size-9 flex-none rounded-[10px] border" />}>
            <XIcon size={16} aria-hidden="true" />
            <span className="sr-only">Fechar</span>
          </SheetClose>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-[22px] overflow-y-auto px-[22px] py-5">
          <div className="border-line text-dim flex h-[150px] flex-none items-center justify-center rounded-xl border bg-[#171717] text-xs">[capa do projeto · 16:9]</div>

          <section aria-labelledby="ficha-label">
            <span id="ficha-label" className={label}>Ficha</span>
            <dl className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-[13px]">
              <dt className="text-dim">Papel</dt><dd className="m-0">{orPlaceholder(project.role, "[seu papel]")}</dd>
              <dt className="text-dim">Período</dt><dd className="m-0">{year ? `${year}` : <span className="text-dim">[mês ano] – [mês ano]</span>}</dd>
              <dt className="text-dim">Cliente</dt><dd className="m-0">{orPlaceholder(project.client, "[cliente ou pessoal]")}</dd>
              <dt className="text-dim">Status</dt>
              <dd className="m-0 flex items-center gap-1.5"><span className="bg-signal size-2 rounded-full" />{project.status ?? "No ar"}</dd>
            </dl>
          </section>

          <section aria-labelledby="stack-label">
            <span id="stack-label" className={label}>Stack</span>
            <ul className="flex flex-wrap gap-1.5">
              {project.stack.map((tech) => (
                <li key={tech} className="border-line-2 text-soft rounded-full border px-2.5 py-0.5 text-xs whitespace-nowrap">{tech}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="result-label">
            <span id="result-label" className={label}>Resultado</span>
            <div className="grid grid-cols-2 gap-2.5">
              {[0, 1].map((i) => (
                <div key={i} className="border-line bg-field-2 rounded-[10px] border px-3.5 py-3">
                  <div className="font-display text-[22px] font-extrabold">[NÚMERO]</div>
                  <div className="text-dim mt-0.5 text-xs">[o que mudou]</div>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="att-label">
            <span id="att-label" className={label}>Anexos · 3</span>
            <div className="flex flex-col gap-1.5">
              {[["tela-inicial.png", "captura"], ["fluxo.png", "captura"]].map(([name, kind]) => (
                <div key={name} className="border-line flex items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-[13px]">
                  <span className="h-7 w-10 flex-none rounded-md bg-[#1f1f1f]" />
                  <span className="flex-1">{name}</span>
                  <span className="text-dim text-xs">{kind}</span>
                </div>
              ))}
            </div>
          </section>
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
