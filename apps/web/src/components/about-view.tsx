import { useQuery } from "@tanstack/react-query";
import { GithubLogoIcon, InstagramLogoIcon, LinkedinLogoIcon, TerminalIcon, WrenchIcon } from "@phosphor-icons/react";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AboutPhotos } from "@/components/about-photos";
import { BotAvatar } from "@/components/bot-avatar";
import { MenuButton } from "@/components/mobile-nav";
import { ICON, PathIcon } from "@/components/path-icon";
import { AmbientBackground } from "@/components/ambient";
import { ABOUT, formatPeriod } from "@/lib/about";
import { openContact } from "@/lib/contact-sheet";
import { projectsQueryOptions } from "@/lib/projects";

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

/** Whole years since "YYYY-MM": "3+ anos". */
function yearsSince(month: string) {
  const [y, m] = month.split("-").map(Number);
  const now = new Date();
  const months = (now.getFullYear() - y!) * 12 + (now.getMonth() + 1 - m!);
  return Math.max(0, Math.floor(months / 12));
}

const card = "border-line bg-card rounded-[14px] border p-5";
const section = "font-display m-0 mb-4 text-xl font-extrabold";

/** Design 14: the About page as a signed welcome e-mail, in the same three columns as the inbox. */
export function AboutView() {
  const projects = useQuery(projectsQueryOptions);
  const featured = (projects.data ?? []).slice(0, 2);
  const years = yearsSince(ABOUT.careerStart);
  const contacts = [
    { label: "GitHub", value: "github.com/LeonardoSarmento", href: ABOUT.links.github, icon: <GithubLogoIcon size={20} aria-hidden="true" /> },
    { label: "LinkedIn", value: "linkedin.com/in/leonardo-araujo-sarmento", href: ABOUT.links.linkedin, icon: <LinkedinLogoIcon size={20} aria-hidden="true" /> },
    { label: "Gmail", value: ABOUT.links.email ?? "", href: ABOUT.links.email ? `mailto:${ABOUT.links.email}` : null, icon: <EnvelopeSimpleIcon size={20} aria-hidden="true" /> },
    { label: "Instagram", value: "@leonardo.a.sarmento", href: ABOUT.links.instagram, icon: <InstagramLogoIcon size={20} aria-hidden="true" /> },
  ];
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
        <Link to="/curriculo" className="border-line hover:[@media(hover:hover)]:bg-row-hover flex flex-col gap-1 border-b px-4 py-3.5">
          <div className="flex items-center gap-2">
            <b className="flex-1 font-semibold">Leonardo Sarmento</b>
            <span className="text-dim flex items-center gap-1 text-xs"><PathIcon d={ICON.clip} size={13} strokeWidth={2} />1</span>
          </div>
          <div className="font-semibold">Currículo</div>
          <div className="text-dim text-xs">curriculo.pdf · sempre atualizado</div>
        </Link>
      </section>

      <main className="relative isolate flex min-w-0 flex-1 flex-col overflow-y-auto">
        <AmbientBackground />
        <div className="border-line text-dim flex items-center gap-1.5 border-b px-4 py-2.5 text-[13px] md:px-6">
          <span className="md:hidden"><MenuButton /></span>
          <span>Sobre</span><span aria-hidden="true">/</span><span className="text-foreground">{ABOUT.headline}</span>
        </div>
        <style href="about-entrance" precedence="default">{entrance}</style>
        <article className="about-enter flex max-w-[780px] flex-col gap-10 px-5 py-8 md:px-12">
          <div>
            {/* Cover (board 14): the same green gradient and grid as a post cover; the avatar overlaps its edge. */}
            <div
              aria-hidden="true"
              data-testid="about-cover"
              className="border-line relative h-28 overflow-hidden rounded-[14px] border bg-[linear-gradient(135deg,#14532d_0%,#0a2e18_45%,#0a0a0a_100%)] md:h-36"
            >
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.06)_1px,transparent_1px)] bg-[length:32px_32px]" />
            </div>
            <div className="flex flex-col gap-5 px-4 sm:flex-row sm:items-start sm:gap-6 md:px-6">
              <span className="bg-background border-background -mt-12 flex-none self-start rounded-full border-4">
                <BotAvatar size={112} mood="happy" still />
              </span>
              <div className="min-w-0 sm:pt-4">
                <h1 className="font-display m-0 mb-2 text-[36px] leading-[1.1] font-extrabold tracking-tight text-balance">{ABOUT.name}</h1>
                <div data-testid="availability" className="text-signal-softer inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden="true" className="bg-signal size-2 rounded-full" />
                    Disponível para <Known value={ABOUT.availableFor} placeholder="TIPO DE TRABALHO" />
                  </span>
                  <span aria-hidden="true" className="text-faint max-sm:hidden">·</span>
                  <span className="text-dim"><Known value={ABOUT.city} placeholder="CIDADE" /></span>
                </div>
              </div>
            </div>
            <p className="font-serif mt-6 mb-0 text-[19px] leading-[1.55]">
              <Known value={ABOUT.intro} placeholder="Apresentação em 2–3 frases: quem você é, o que constrói, o que busca." />
            </p>
          </div>

          <dl className="border-line bg-card m-0 grid grid-cols-1 overflow-hidden rounded-[14px] border sm:grid-cols-2 sm:divide-x sm:divide-[var(--line)]">
            {[
              ["Foco", <Known key="f" value={ABOUT.focus} placeholder="foco atual" />],
              ["Experiência", `${years}+ anos`],
            ].map(([label, value]) => (
              <div key={String(label)} className="border-line border-b px-4 py-3 last:border-b-0 sm:border-b-0">
                <dt className="text-faint text-[11px] tracking-[0.06em] uppercase">{label}</dt>
                <dd className="m-0 mt-1 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-4 md:grid-cols-2">
            <section className={card} aria-label="No que trabalho">
              <h2 className="font-display m-0 mb-3 flex items-center gap-2.5 text-[15px] font-extrabold">
                <span className="bg-line text-signal-soft flex size-8 items-center justify-center rounded-lg"><TerminalIcon size={16} aria-hidden="true" /></span>
                No que trabalho
              </h2>
              <p className="text-soft m-0 leading-relaxed"><Known value={ABOUT.work} placeholder="Tipo de problema que gosta de resolver e como trabalha." /></p>
            </section>
            <section className={card} aria-label="Ferramentas">
              <h2 className="font-display m-0 mb-3 flex items-center gap-2.5 text-[15px] font-extrabold">
                <span className="bg-line text-signal-soft flex size-8 items-center justify-center rounded-lg"><WrenchIcon size={16} aria-hidden="true" /></span>
                Ferramentas
              </h2>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {ABOUT.tools.map((tool) => (
                  <li key={tool.name} className="flex items-baseline gap-2.5 text-[13px]">
                    <span aria-hidden="true" className="size-[7px] flex-none translate-y-[-1px] rounded-full" style={{ background: tool.color }} />
                    <b className="w-[84px] flex-none font-semibold">{tool.name}</b>
                    <span className="text-dim">{tool.note}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section aria-label="Trajetória">
            <h2 className={section}>Trajetória</h2>
            <ol className="m-0 flex list-none flex-col p-0">
              {ABOUT.timeline.map((item) => (
                <li key={`${item.start}-${item.title}`} className="grid grid-cols-[140px_1fr] max-sm:grid-cols-1 max-sm:gap-y-1">
                  <div className={`text-xs leading-snug sm:pt-1 sm:pr-5 sm:text-right ${item.end === null ? "text-signal-soft font-semibold" : "text-dim"}`}>{formatPeriod(item)}</div>
                  <div className="border-line relative pb-8 last:pb-0 sm:border-l sm:pl-5">
                    <span aria-hidden="true" className={`absolute top-1.5 -left-[5.5px] size-2.5 rounded-full max-sm:hidden ${item.end === null ? "bg-signal" : "border-line-3 bg-background border"}`} />
                    <b className="font-display block text-base font-extrabold">{item.title}</b>
                    <div className="text-dim mt-0.5 text-[13px]">{[item.place, item.location].filter(Boolean).join(" · ")}</div>
                    <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
                      {item.notes.map((note) => (
                        <li key={note} className="text-soft flex gap-2 leading-relaxed"><span aria-hidden="true" className="text-faint">–</span>{note}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-label="Pesquisa e desenvolvimento">
            <h2 className={section}>Pesquisa e desenvolvimento</h2>
            <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
              {[...ABOUT.rdProjects].sort((a, b) => b.since - a.since).map((project) => (
                <li key={project.title} className="border-line bg-card flex flex-col gap-1.5 rounded-[14px] border p-4">
                  <b className="font-display text-[15px] leading-snug font-extrabold">{project.title}</b>
                  <span className="text-dim text-xs">{[project.client, project.years, project.role].filter(Boolean).join(" · ")}</span>
                  <span className="text-soft text-[13px] leading-normal">{project.summary}</span>
                </li>
              ))}
            </ul>
          </section>

          {featured.length > 0 ? (
            <section aria-label="Trabalhos em destaque">
              <div className="mb-4 flex items-baseline">
                <h2 className={`${section} mb-0 flex-1`}>Trabalhos em destaque</h2>
                <Link to="/projetos" className="text-signal-soft text-[13px] hover:underline">Ver todos</Link>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {featured.map((project) => (
                  <Link key={project.slug} to="/projetos/$slug" params={{ slug: project.slug }} data-press className="border-line bg-card flex flex-col gap-1.5 rounded-[14px] border p-4 active:scale-[0.99] hover:[@media(hover:hover)]:bg-row-hover">
                    <b className="font-display text-base font-extrabold">{project.title}</b>
                    <span className="text-dim text-[13px] leading-normal">{project.summary}</span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <AboutPhotos className={section} />

          <footer aria-label="Assinatura" className="border-callout-line bg-callout rounded-[16px] border p-5">
            <div className="flex flex-wrap items-center gap-4">
              <BotAvatar size={44} mood="happy" still />
              <div className="min-w-0 flex-1">
                <div className="font-display text-xl font-extrabold">Vamos conversar?</div>
                <div className="text-signal-softer text-[13px]">Escreva por aqui ou chame por onde preferir: a resposta chega por e-mail.</div>
              </div>
              <Link to="/curriculo" data-press className="border-line-3 inline-flex h-9 items-center rounded-lg border px-3.5 text-[13px] active:scale-[0.97] hover:[@media(hover:hover)]:bg-row-hover">Currículo (PDF)</Link>
              <button type="button" onClick={() => openContact()} data-press className="bg-cta inline-flex h-9 items-center rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">Responder</button>
            </div>
            <ul className="m-0 mt-4 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 sm:grid-cols-2">
              {contacts.map((c) => (
                <li key={c.label} className="min-w-0">
                  <a
                    href={c.href ?? undefined}
                    target={c.href?.startsWith("mailto:") ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    className="border-line-2 bg-background/50 flex min-h-[60px] items-center gap-3 rounded-xl border px-4 py-2.5 hover:[@media(hover:hover)]:bg-row-hover"
                  >
                    <span className="bg-line flex size-9 flex-none items-center justify-center rounded-lg">{c.icon}</span>
                    <span className="min-w-0 flex-1">
                      <b className="block font-semibold">{c.label}</b>
                      <span className="text-dim block truncate text-xs">{c.value}</span>
                    </span>
                    <span aria-hidden="true" className="text-dim">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </footer>
        </article>
      </main>
    </div>
  );
}
