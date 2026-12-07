import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Blocks, Compass, Package, Ruler, Scale } from "lucide-react";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import type { ReactNode } from "react";

import { Logo } from "@/components/logo";
import { i18n } from "@/lib/i18n";
import { baseOptions } from "@/lib/layout.shared";

export const Route = createFileRoute("/{-$lang}/")({
  component: Home,
});

const icons = {
  produto: <Package className="size-5" />,
  arquitetura: <Blocks className="size-5" />,
  decisoes: <Scale className="size-5" />,
  padroes: <Ruler className="size-5" />,
  guias: <Compass className="size-5" />,
} satisfies Record<string, ReactNode>;

const order = ["produto", "arquitetura", "decisoes", "padroes", "guias"] as const;

const copy = {
  pt: {
    badge: "Template de projeto · documentação",
    title: "Arquitetura, organização e padrões prontos para começar",
    lead: "Um monorepo com TanStack Start, Hono, tRPC, Better Auth, Drizzle e Cloudflare D1, e a documentação que explica cada decisão para você manter o mesmo padrão em todo projeto.",
    open: "Abrir a documentação",
    flows: "Como usar este template",
    hint: "Pesquise com",
    stats: [
      ["Better Auth", "login e sessão"],
      ["tRPC + Hono", "API tipada"],
      ["Drizzle + D1", "banco e migrações"],
      ["Mermaid + BPMN", "diagramas nas docs"],
    ],
    sections: {
      produto: ["Produto", "Modelo para requisitos, histórias de usuário e fluxos em BPMN."],
      arquitetura: [
        "Arquitetura",
        "Monorepo, apps e pacotes, dados, autenticação e infraestrutura.",
      ],
      decisoes: [
        "Decisões",
        "ADRs agrupados por tema, com contexto, alternativas e consequências.",
      ],
      padroes: ["Padrões", "Regras de código, API, banco, autenticação, UI e princípios SOLID."],
      guias: ["Guias", "Usar o template, rodar o projeto e o fluxo de trabalho."],
    },
  },
  en: {
    badge: "Project template · documentation",
    title: "Architecture, organization and standards, ready to start",
    lead: "A monorepo with TanStack Start, Hono, tRPC, Better Auth, Drizzle and Cloudflare D1, plus the documentation that explains each decision so every project keeps the same pattern.",
    open: "Open the documentation",
    flows: "How to use this template",
    hint: "Search with",
    stats: [
      ["Better Auth", "login and session"],
      ["tRPC + Hono", "typed API"],
      ["Drizzle + D1", "database and migrations"],
      ["Mermaid + BPMN", "diagrams in the docs"],
    ],
    sections: {
      produto: ["Product", "A model for requirements, user stories and BPMN flows."],
      arquitetura: [
        "Architecture",
        "Monorepo, apps and packages, data, authentication and infrastructure.",
      ],
      decisoes: [
        "Decisions",
        "ADRs grouped by topic, with context, alternatives and consequences.",
      ],
      padroes: [
        "Standards",
        "Rules for code, API, database, authentication, UI and SOLID principles.",
      ],
      guias: ["Guides", "Use the template, run the project and the workflow."],
    },
  },
} as const;

function Home() {
  const { lang = i18n.defaultLanguage } = Route.useParams();
  const text = lang === "en" ? copy.en : copy.pt;

  return (
    <HomeLayout {...baseOptions(lang)}>
      <div className="relative isolate flex flex-1 flex-col overflow-hidden">
        {/* Soft green glow and a faint grid behind the hero. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_oklab,var(--color-fd-primary)_22%,transparent),transparent)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] opacity-[0.35] [background-image:linear-gradient(to_right,var(--color-fd-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-fd-border)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(70%_70%_at_50%_0%,black,transparent)]"
        />

        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-14 px-4 py-16 sm:py-24">
          <header className="flex flex-col items-center gap-5 text-center">
            <Logo size={64} />
            <span className="rounded-full border bg-fd-card/70 px-3 py-1 text-xs font-medium text-fd-muted-foreground backdrop-blur">
              {text.badge}
            </span>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              {text.title}
            </h1>
            <p className="max-w-xl text-lg text-fd-muted-foreground text-pretty">{text.lead}</p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/{-$lang}/docs/$"
                params={{ lang, _splat: "" }}
                className="rounded-lg bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground shadow-sm transition-opacity hover:opacity-90"
              >
                {text.open}
              </Link>
              <Link
                to="/{-$lang}/docs/$"
                params={{ lang, _splat: "guias/usar-este-template" }}
                className="rounded-lg border bg-fd-card px-5 py-2.5 text-sm font-medium transition-colors hover:bg-fd-accent"
              >
                {text.flows}
              </Link>
            </div>
            <p className="text-xs text-fd-muted-foreground">
              {text.hint}{" "}
              <kbd className="rounded border bg-fd-card px-1.5 py-0.5 font-mono text-[0.7rem]">
                Ctrl
              </kbd>{" "}
              <kbd className="rounded border bg-fd-card px-1.5 py-0.5 font-mono text-[0.7rem]">
                K
              </kbd>
            </p>
          </header>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-fd-border sm:grid-cols-4">
            {text.stats.map(([value, label]) => (
              <div key={label} className="flex flex-col items-center gap-0.5 bg-fd-card px-4 py-5">
                <dt className="sr-only">{label}</dt>
                <dd className="text-3xl font-semibold tabular-nums text-fd-primary">{value}</dd>
                <dd className="text-xs text-fd-muted-foreground">{label}</dd>
              </div>
            ))}
          </dl>

          <section aria-label="Seções" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {order.map((key, index) => {
              const [title, description] = text.sections[key];
              return (
                <Link
                  key={key}
                  to="/{-$lang}/docs/$"
                  params={{ lang, _splat: key }}
                  className={`group relative flex flex-col gap-3 rounded-xl border bg-fd-card p-6 transition-colors hover:border-fd-primary/40 hover:bg-fd-accent ${
                    index === 0 ? "lg:col-span-2" : ""
                  }`}
                >
                  <span className="flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-fd-primary/10 text-fd-primary">
                      {icons[key]}
                    </span>
                    <ArrowUpRight className="size-4 text-fd-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fd-primary" />
                  </span>
                  <span className="text-lg font-medium">{title}</span>
                  <span className="max-w-md text-sm text-fd-muted-foreground text-pretty">
                    {description}
                  </span>
                </Link>
              );
            })}
          </section>
        </main>
      </div>
    </HomeLayout>
  );
}
