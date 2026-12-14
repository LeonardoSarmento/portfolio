import type { AppRouter } from "@portfolio/api/routers/index";
import { POSTS_PAGE } from "@portfolio/api/schemas/post-limits";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";

import { coverFor } from "@/lib/covers";
import { dayOf } from "@/lib/dates";
import { useTRPC } from "@/utils/trpc";

/** The site has one author; the server does not send a sender name (ADR 0003: posts are e-mails). */
export const AUTHOR_NAME = "Leonardo Sarmento";

/** What the list shows. The body is fetched only when a post is opened. */
export type Post = {
  slug: string;
  subject: string;
  from: string;
  date: string;
  labels: Array<string>;
  preview: string;
  /** The cover's URL; null when the post has none (the list then draws the gradient). */
  cover: string | null;
  /** Files attached to the post (the cover and inline images are not counted). */
  attachments: number;
};

type Trpc = TRPCOptionsProxy<AppRouter>;

/**
 * The excerpt is raw Markdown, cut at 200 characters; the list preview is plain text. Only markup is
 * removed (fences, headings, list markers, emphasis, link targets), so "2048" and "Node.js" stay.
 */
export function previewOf(excerpt: string, max = 120) {
  return excerpt
    .replaceAll(/```[\s\S]*?(```|$)/g, " ")
    .replaceAll(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replaceAll(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replaceAll(/[*`|~]/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export { dayOf };

/**
 * The list's filters, in the URL (ADR 0014). `labels` is a comma-separated list (AND: a post must have every
 * one), `de` and `ate` are ISO days (yyyy-mm-dd, both ends included). Labels are lowercase with no commas
 * (the server's label schema), so a comma is a safe separator.
 */
export type ListSearch = {
  labels?: string;
  de?: string;
  ate?: string;
  /**
   * Input alias only: the old `?label=x` links (the reader's label chips still build it). parseListSearch
   * merges it into `labels`, and the list never writes it. Kept in the type so those links still type-check.
   */
  label?: string;
};

/** The labels in a `labels` search value, in the order the URL gives them. */
export const labelsOf = (labels?: string): Array<string> => (labels ? labels.split(",") : []);

/** A yyyy-mm-dd that is a real calendar day. Anything else (typos, 31 de fevereiro) is ignored. */
export function parseDay(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {return undefined;}
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real ? value : undefined;
}

/**
 * `labels=a,b` is canonical. The old `label=a` (links from before several labels, the reader's chips) is still
 * read, and merged in, so those links keep filtering.
 */
export function parseListSearch(s: Record<string, unknown>): ListSearch {
  const names = [s.labels, s.label]
    .flatMap((v) => (typeof v === "string" ? v.split(",") : []))
    .map((name) => name.trim().toLowerCase())
    .filter((name, i, all) => name !== "" && all.indexOf(name) === i);
  return { labels: names.length > 0 ? names.join(",") : undefined, de: parseDay(s.de), ate: parseDay(s.ate) };
}

type Row = {
  slug: string;
  subject: string;
  labels: Array<string>;
  publishedAt: string | null;
  excerpt: string;
  cover: string | null;
  attachmentCount: number;
};

function toPost(row: Row): Post {
  return {
    slug: row.slug,
    subject: row.subject,
    from: AUTHOR_NAME,
    // Dates travel as ISO strings (no transformer, ADR 0028); the list shows the day.
    date: dayOf(row.publishedAt),
    labels: row.labels,
    preview: previewOf(row.excerpt),
    cover: row.cover ?? coverFor("posts", row.slug),
    attachments: row.attachmentCount,
  };
}

// One page at the server's ceiling: enough for the whole inbox today. Following `nextCursor`
// (infinite scroll) is the next step once there are more posts than one page.
export const listPostsOptions = (trpc: Trpc) =>
  trpc.post.list.queryOptions({ limit: POSTS_PAGE.max });

export const postOptions = (trpc: Trpc, slug: string) => trpc.post.bySlug.queryOptions({ slug });

/** The same list for screens that must not wait for it (the front page): empty until it arrives, or if it fails. */
export function useRecentPosts() {
  const trpc = useTRPC();
  return useQuery({
    ...listPostsOptions(trpc),
    select: (page) => page.items.map(toPost),
  });
}

export function usePosts() {
  const trpc = useTRPC();
  return useSuspenseQuery({
    ...listPostsOptions(trpc),
    select: (page) => page.items.map(toPost),
  });
}

export function usePost(slug: string) {
  const trpc = useTRPC();
  // A cover the author sent wins; without one, the print made for that post (lib/covers.ts).
  return useSuspenseQuery(postOptions(trpc, slug));
}

/** True when the server answered "no such post" (a draft looks the same as a missing post). */
export function isNotFound(error: unknown) {
  return error instanceof TRPCClientError && error.data?.code === "NOT_FOUND";
}
