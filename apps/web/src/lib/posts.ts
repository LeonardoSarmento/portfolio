import { queryOptions } from "@tanstack/react-query";

import { parseFrontmatter, parseList } from "@/lib/frontmatter";

export type Post = {
  slug: string;
  subject: string;
  from: string;
  date: string;
  labels: Array<string>;
  preview: string;
  body: string;
};

const files = import.meta.glob("../content/posts/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function parse(path: string, raw: string): Post {
  const { meta, body } = parseFrontmatter(raw);
  return {
    slug: path.split("/").pop()!.replace(/\.md$/, ""),
    subject: meta.subject ?? "(sem assunto)",
    from: meta.from ?? "",
    date: meta.date ?? "",
    labels: parseList(meta.labels),
    preview: body.replaceAll(/[#>*`|\-\d.]+/g, " ").replaceAll(/\s+/g, " ").trim().slice(0, 120),
    body,
  };
}

// Async so the source can later move to tRPC/D1 without touching callers.
async function loadPosts(): Promise<Array<Post>> {
  return Object.entries(files)
    .map(([path, raw]) => parse(path, raw))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const postsQueryOptions = queryOptions({
  queryKey: ["posts"],
  queryFn: loadPosts,
});
