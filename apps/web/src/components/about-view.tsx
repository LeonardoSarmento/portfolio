import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { BotAvatar } from "@/components/bot-avatar";
import { SideNav } from "@/components/side-nav";
import { ABOUT } from "@/lib/about";

// The only screen with a staggered entrance (docs: Telas → Sobre): each block rises 8 px and fades
// in, 40 ms after the one before. Reduced motion keeps only the fade.
const entrance = `
@keyframes about-enter { from { opacity: 0; transform: translateY(8px); } }
@keyframes about-fade { from { opacity: 0; } }
.about-enter > * { animation: about-enter 300ms cubic-bezier(0.23, 1, 0.32, 1) both; }
.about-enter > *:nth-child(2) { animation-delay: 50ms; }
.about-enter > *:nth-child(3) { animation-delay: 90ms; }
.about-enter > *:nth-child(n + 4) { animation-delay: 120ms; }
@media (prefers-reduced-motion: reduce) { .about-enter > * { animation-name: about-fade; } }
`;

/** A fact the author has not given yet: shown as a visible placeholder, not as an invented value. */
function Placeholder({ children }: { children: ReactNode }) {
  return <span className="text-muted-foreground" data-placeholder>[{children}]</span>;
}

function Known({ value, placeholder }: { value: string | null; placeholder: string }) {
  return value ? value : <Placeholder>{placeholder}</Placeholder>;
}

const linkClass =
  "inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-sm hover:bg-muted active:scale-[0.97] transition-transform";

function ExternalLink({ href, label }: { href: string | null; label: string }) {
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {label} ↗
    </a>
  ) : (
    <span className={`${linkClass} text-muted-foreground border-dashed`} data-placeholder>
      [{label}]
    </span>
  );
}

export function AboutView() {
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)] overflow-hidden md:grid-cols-[var(--side-w,12rem)_1fr]">
      <div className="hidden md:block">
        <SideNav />
      </div>
      <main className="overflow-y-auto p-4 md:p-8">
        <style href="about-entrance" precedence="default">
          {entrance}
        </style>
        <article className="about-enter max-w-[48rem]">
          <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
            <BotAvatar size={112} mood="happy" />
            <div className="min-w-0">
              <h1 className="font-heading mb-2 text-3xl font-extrabold tracking-tight text-balance">
                {ABOUT.headline}
              </h1>
              <div
                data-testid="availability"
                className="border-primary/40 bg-primary/10 inline-flex items-center gap-2 rounded-full border px-3 py-0.5 text-sm"
              >
                <span aria-hidden="true" className="bg-primary size-2 rounded-full" />
                <span>
                  Disponível para <Known value={ABOUT.availableFor} placeholder="TIPO DE TRABALHO" />
                </span>
              </div>
            </div>
          </div>

          <div className="typeset typeset-docs">
            <p className="text-lg">
              <Known value={ABOUT.intro} placeholder="Apresentação em 2–3 frases: quem você é, o que constrói, o que busca." />
            </p>
            <h2>No que trabalho</h2>
            <p>
              <Known value={ABOUT.focus} placeholder="Foco atual e tipo de problema que gosta de resolver." />
            </p>
            <h2>Ferramentas</h2>
            <ul className="not-prose m-0 flex list-none flex-wrap gap-2 p-0 font-sans text-xs">
              {ABOUT.tools.map((tool) => (
                <li key={tool} className="rounded-full border px-2.5 py-0.5">
                  {tool}
                </li>
              ))}
            </ul>
            <h2>Trajetória</h2>
            {ABOUT.timeline.length === 0 ? (
              <p>
                <Placeholder>ANO · cargo ou projeto, em uma linha</Placeholder>
              </p>
            ) : (
              <ol className="not-prose ml-1 flex list-none flex-col gap-3.5 border-l pl-0 font-sans text-sm">
                {ABOUT.timeline.map((item) => (
                  <li key={`${item.year}-${item.title}`} className="relative pl-4">
                    <span aria-hidden="true" className="bg-primary absolute top-1.5 -left-[5px] size-[9px] rounded-full" />
                    <b className="font-semibold">
                      {item.year} · {item.title}
                    </b>
                    <div className="text-muted-foreground mt-0.5 text-[13px]">{item.note}</div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <footer className="mt-9 border-t pt-5" aria-label="Assinatura">
            <div className="font-heading text-base font-extrabold">{ABOUT.name}</div>
            <div className="text-muted-foreground mt-0.5 mb-3.5 text-sm">
              <Known value={ABOUT.role} placeholder="Seu cargo" /> · <Known value={ABOUT.city} placeholder="cidade" />
            </div>
            <div className="flex flex-wrap gap-2">
              <ExternalLink href={ABOUT.links.github} label="GitHub" />
              <ExternalLink href={ABOUT.links.linkedin} label="LinkedIn" />
              <ExternalLink href={ABOUT.links.resume} label="Baixar currículo (PDF)" />
              <Link
                to="/contato"
                className="bg-primary text-primary-foreground inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold active:scale-[0.97] transition-transform"
              >
                Responder
              </Link>
            </div>
          </footer>
        </article>
      </main>
    </div>
  );
}
