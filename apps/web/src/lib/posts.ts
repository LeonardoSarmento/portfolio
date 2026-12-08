import type { AppRouter } from "@portfolio/api/routers/index";
import { POSTS_PAGE } from "@portfolio/api/schemas/post";
import { useSuspenseQuery } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";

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
};

type Trpc = TRPCOptionsProxy<AppRouter>;

/**
 * The excerpt is raw Markdown, cut at 200 characters; the list preview is plain text. Only markup is
 * removed (fences, headings, list markers, emphasis, link targets), so "2048" and "Node.js" stay.
 */
export function previewOf(excerpt: string) {
  return excerpt
    .replaceAll(/```[\s\S]*?(```|$)/g, " ")
    .replaceAll(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replaceAll(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replaceAll(/[*`|~]/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

/** The author's calendar day, in Brazil's time zone: a post published at 22h still shows its own day. */
export function dayOf(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }) : "";
}

type Row = { slug: string; subject: string; labels: Array<string>; publishedAt: string | null; excerpt: string };

function toPost(row: Row): Post {
  return {
    slug: row.slug,
    subject: row.subject,
    from: AUTHOR_NAME,
    // Dates travel as ISO strings (no transformer, ADR 0028); the list shows the day.
    date: dayOf(row.publishedAt),
    labels: row.labels,
    preview: previewOf(row.excerpt),
  };
}

// One page at the server's ceiling: enough for the whole inbox today. Following `nextCursor`
// (infinite scroll) is the next step once there are more posts than one page.
export const listPostsOptions = (trpc: Trpc) =>
  trpc.post.list.queryOptions({ limit: POSTS_PAGE.max });

export const postOptions = (trpc: Trpc, slug: string) => trpc.post.bySlug.queryOptions({ slug });

export function usePosts() {
  const trpc = useTRPC();
  return useSuspenseQuery({
    ...listPostsOptions(trpc),
    select: (page) => page.items.map(toPost),
  });
}

export function usePost(slug: string) {
  const trpc = useTRPC();
  return useSuspenseQuery(postOptions(trpc, slug));
}

/** True when the server answered "no such post" (a draft looks the same as a missing post). */
export function isNotFound(error: unknown) {
  return error instanceof TRPCClientError && error.data?.code === "NOT_FOUND";
}
