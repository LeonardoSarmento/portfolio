import { useQuery, useSuspenseQuery } from "@tanstack/react-query";

import { listPostsOptions } from "@/lib/posts";
import { projectsQueryOptions } from "@/lib/projects";
import { useTRPC } from "@/utils/trpc";

export type Days = 7 | 30 | 90;

/** The range in the address (`?dias=7`); anything else is the default 30 days. */
export function parseDays(value: unknown): Days {
  const n = Number(value);
  return n === 7 || n === 90 ? n : 30;
}

export function useOverview(days: Days) {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.analytics.overview.queryOptions({ days }));
}

/** Slug → title for posts and projects, so the tables read as names; a slug with no title (a draft, a removed post) shows as is. */
export function useTitles() {
  const trpc = useTRPC();
  const posts = useQuery({ ...listPostsOptions(trpc), select: (page) => new Map(page.items.map((p) => [p.slug, p.subject])) });
  const projects = useQuery({ ...projectsQueryOptions, select: (list) => new Map(list.map((p) => [p.slug, p.title])) });
  return { posts: posts.data, projects: projects.data };
}

/** The public screens, by their path. */
export const PAGE_NAMES: Record<string, string> = {
  "/": "Sobre (início)",
  "/sobre": "Sobre",
  "/posts": "Posts (lista)",
  "/projetos": "Projetos (lista)",
  "/contato": "Contato",
  "/curriculo": "Currículo",
};

export const CONVERSION_NAMES: Record<string, string> = {
  contact_sent: "Mensagem enviada",
  download: "Download de arquivo",
};

export const nf = new Intl.NumberFormat("pt-BR");

/** "1 min 05 s" / "42 s"; "–" without a sample. */
export function duration(seconds: number | null) {
  if (seconds === null) {return "–";}
  if (seconds < 60) {return `${seconds} s`;}
  return `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, "0")} s`;
}

export const percent = (rate: number) => `${Math.round(rate * 100)}%`;

/** LCP: under 2.5 s is "good" by the web's own measure. */
export const seconds1 = (ms: number | null) => (ms === null ? "–" : `${(ms / 1000).toFixed(1).replace(".", ",")} s`);

export const ACTION_NAMES: Record<string, string> = {
  busca_aberta: "Abriram a busca",
  contato_aberto: "Abriram o contato",
  painel_sumario: "Sumário do post",
  painel_texto: "Tamanho do texto",
  painel_compartilhar: "Compartilhar",
  anexo_aberto: "Abriram um anexo",
  menu_de_acoes: "Menu de ações (celular)",
  ficha_do_projeto: "Ficha do projeto",
  filtro_tema: "Filtraram por tema",
  filtro_periodo: "Filtraram por período",
  vista: "Trocaram de vista",
};

type Titles = ReturnType<typeof useTitles>;

/** "post:slug" / "project:slug" / "page:/path" as a name a person reads. */
export function pageLabel(name: string, titles: Titles) {
  const [kind, ...rest] = name.split(":");
  const target = rest.join(":");
  if (kind === "post") {return titles.posts?.get(target) ?? target;}
  if (kind === "project") {return titles.projects?.get(target) ?? target;}
  return PAGE_NAMES[target] ?? target;
}

/** "14/11 a 13/12/2026": the days the numbers cover, from the series' own first and last day. */
export function rangeLabel(series: Array<{ day: string }>) {
  const first = series[0]?.day;
  const last = series.at(-1)?.day;
  if (!first || !last) {return "";}
  const dm = (day: string) => day.split("-").reverse().slice(0, 2).join("/");
  return `${dm(first)} a ${dm(last)}/${last.slice(0, 4)}.`;
}
