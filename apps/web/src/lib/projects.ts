import { queryOptions } from "@tanstack/react-query";

import { coverFor } from "@/lib/covers";
import { parseFrontmatter, parseList } from "@/lib/frontmatter";

export type Project = {
  slug: string;
  title: string;
  summary: string;
  date: string;
  stack: Array<string>;
  repo?: string;
  demo?: string;
  /** Optional facts for the quick sheet; a project that does not say them shows no row. */
  role?: string;
  client?: string;
  status?: string;
  /** An image of the project (front matter `cover:`, an https URL or a path under /); without one, a cover is drawn. */
  cover?: string;
  /** Whether the résumé may list it (front matter `curriculo: nao` keeps one out). It stays on the site either way. */
  resume: boolean;
  /** A short name and a one-line summary for the résumé only (front matter `curto:` and `resumo:`): it has room for few words. The site keeps the full ones. */
  resumeTitle?: string;
  resumeSummary?: string;
  body: string;
};

const files = import.meta.glob("../content/projects/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

// Only http(s) links are rendered, so front matter can never inject a `javascript:` URL.
const safeUrl = (value: string | undefined) => (value && /^https?:\/\//.test(value) ? value : undefined);

/** Only https images or site paths: front matter can never inject another scheme. */
const safeCover = (value: string | undefined) => (value && /^(https:\/\/|\/(?![/\\]))/.test(value) ? value : undefined);

function parse(path: string, raw: string): Project {
  const { meta, body } = parseFrontmatter(raw);
  return {
    slug: path.split("/").pop()!.replace(/\.md$/, ""),
    title: meta.title ?? "(sem título)",
    summary: meta.summary ?? "",
    date: meta.date ?? "",
    stack: parseList(meta.stack),
    repo: safeUrl(meta.repo),
    demo: safeUrl(meta.demo),
    role: meta.role || undefined,
    client: meta.client || undefined,
    status: meta.status || undefined,
    resumeTitle: meta.curto || undefined,
    resumeSummary: meta.resumo || undefined,
    resume: meta.curriculo?.trim().toLowerCase() !== "nao",
    cover: safeCover(meta.cover) ?? coverFor("projects", path.split("/").pop()!.replace(/\.md$/, "")) ?? undefined,
    body,
  };
}

// Async so the source can later move to tRPC/D1 without touching callers.
async function loadProjects(): Promise<Array<Project>> {
  return Object.entries(files)
    .map(([path, raw]) => parse(path, raw))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const projectsQueryOptions = queryOptions({
  queryKey: ["projects"],
  queryFn: loadProjects,
});
