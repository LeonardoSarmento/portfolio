import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { BotAvatar } from "@/components/bot-avatar";
import { MenuButton } from "@/components/mobile-nav";
import { ICON, PathIcon } from "@/components/path-icon";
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
  return <span className="text-dim" data-placeholder>[{children}]</span>;
}

function Known({ value, placeholder }: { value: string | null; placeholder: string }) {
  return value ? value : <Placeholder>{placeholder}</Placeholder>;
}

const linkClass = "border-line-2 text-foreground inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-[13px] hover:[@media(hover:hover)]:bg-row-hover active:scale-[0.97]";

function ExternalLink({ href, label }: { href: string | null; label: string }) {
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {label} ↗
    </a>
  ) : (
    <span className={`${linkClass} text-dim border-dashed`} data-placeholder>
      {label} ↗
    </span>
  );
}

/** Design 14: the About page as a signed welcome e-mail, in the same three columns as the inbox. */
export function AboutView() {
  return (
    <div className="font-ui flex h-full min-h-0 text-sm">
      <section aria-label="Lista de mensagens da pasta Sobre" className="border-line hidden w-[340px] min-w-0 flex-none flex-col border-r md:flex">
        <header className="border-line border-b px-4 py-3.5">
          <h2 className="font-display m-0 text-lg font-extrabold">Sobre</h2>
        </header>
        <div className="bg-selected border-line border-l-signal flex flex-col gap-1 border-b border-l-[3px] px-4 py-3.5">
          <div className="flex items-center gap-2"><b className="flex-1 font-semibold">Leonardo Sarmento</b><span className="text-dim text-xs">fixado</span></div>
          <div className="font-semibold">{ABOUT.headline}</div>
          <div className="text-dim text-xs leading-normal">{ABOUT.tagline ?? "[Uma linha: o que você faz e no que está focado agora.]"}</div>
        </div>
        <div className="border-line hover:[@media(hover:hover)]:bg-row-hover flex flex-col gap-1 border-b px-4 py-3.5">
          <div className="flex items-center gap-2">
            <b className="flex-1 font-semibold">Leonardo Sarmento</b>
            <span className="text-dim flex items-center gap-1 text-xs"><PathIcon d={ICON.clip} size={13} strokeWidth={2} />1</span>
          </div>
          <div className="font-semibold">Currículo</div>
          <div className="text-dim text-xs">curriculo.pdf · [atualizado em DATA]</div>
        </div>
      </section>

      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <div className="border-line text-dim flex items-center gap-1.5 border-b px-4 py-2.5 text-[13px] md:px-6">
          <span className="md:hidden"><MenuButton /></span>
          <span>Sobre</span><span aria-hidden="true">/</span><span className="text-foreground">{ABOUT.headline}</span>
        </div>
        <style href="about-entrance" precedence="default">{entrance}</style>
        <article className="about-enter max-w-[780px] px-5 py-8 md:px-12">
          <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
            <BotAvatar size={112} mood="happy" still />
            <div className="min-w-0">
              <h1 className="font-display m-0 mb-2 text-[32px] leading-[1.15] font-extrabold tracking-tight text-balance">{ABOUT.headline}</h1>
              <div data-testid="availability" className="border-callout-line bg-callout text-signal-softer inline-flex items-center gap-2 rounded-full border px-3 py-[3px] text-[13px]">
                <span aria-hidden="true" className="bg-signal size-2 rounded-full" />
                <span>Disponível para <Known value={ABOUT.availableFor} placeholder="TIPO DE TRABALHO" /></span>
              </div>
            </div>
          </div>

          <div className="inbox-prose typeset typeset-docs">
            <p className="text-foreground text-[17px]">
              <Known value={ABOUT.intro} placeholder="Apresentação em 2–3 frases: quem você é, o que constrói, o que busca." />
            </p>
            <h2>No que trabalho</h2>
            <p><Known value={ABOUT.focus} placeholder="Foco atual e tipo de problema que gosta de resolver." /></p>
            <h2>Ferramentas</h2>
            <ul className="not-prose m-0 mb-4 flex list-none flex-wrap gap-2 p-0 font-ui text-xs">
              {[...ABOUT.tools, "[outra]"].map((tool) => (
                <li key={tool} className="border-line-2 text-soft rounded-full border px-2.5 py-0.5">{tool}</li>
              ))}
            </ul>
            <h2>Trajetória</h2>
            <ol className="not-prose border-line ml-1 flex list-none flex-col gap-3.5 border-l p-0 font-ui text-sm">
              {(ABOUT.timeline.length > 0 ? ABOUT.timeline : [{ year: "[ANO]", title: "[cargo ou projeto]", note: "[uma linha]" }, { year: "[ANO]", title: "[cargo ou projeto]", note: "[uma linha]" }]).map((item, i) => (
                <li key={`${item.year}-${i}`} className="relative pl-[18px]">
                  <span aria-hidden="true" className={`absolute top-1.5 -left-[5px] size-[9px] rounded-full ${i === 0 ? "bg-signal" : "bg-line-3"}`} />
                  <b className="font-semibold">{item.year} · {item.title}</b>
                  <div className="text-dim mt-0.5 text-[13px]">{item.note}</div>
                </li>
              ))}
            </ol>
          </div>

          <footer className="border-line mt-9 border-t pt-[18px]" aria-label="Assinatura">
            <div className="font-display text-base font-extrabold">{ABOUT.name}</div>
            <div className="text-dim mt-0.5 mb-3.5 text-[13px]"><Known value={ABOUT.role} placeholder="Seu cargo" /> · <Known value={ABOUT.city} placeholder="cidade" /></div>
            <div className="flex flex-wrap gap-2">
              <ExternalLink href={ABOUT.links.github} label="GitHub" />
              <ExternalLink href={ABOUT.links.linkedin} label="LinkedIn" />
              <ExternalLink href={ABOUT.links.resume} label="Baixar currículo (PDF)" />
              <Link to="/contato" data-press className="bg-cta inline-flex h-9 items-center rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">Responder</Link>
            </div>
          </footer>
        </article>
      </main>
    </div>
  );
}
