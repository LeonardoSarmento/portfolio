import { queryOptions } from "@tanstack/react-query";

import { parseFrontmatter, parseList } from "@/lib/frontmatter";

export type Project = {
  slug: string;
  title: string;
  summary: string;
  date: string;
  stack: Array<string>;
  repo?: string;
  demo?: string;
  body: string;
};

const files = import.meta.glob("../content/projects/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

// Only http(s) links are rendered, so front matter can never inject a `javascript:` URL.
const safeUrl = (value: string | undefined) => (value && /^https?:\/\//.test(value) ? value : undefined);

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
