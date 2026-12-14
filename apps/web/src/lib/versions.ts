import type { AppRouter } from "@portfolio/api/routers/index";
import { POST_VERSIONS_PAGE } from "@portfolio/api/schemas/post-limits";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";

import { useTRPC } from "@/utils/trpc";

type Trpc = TRPCOptionsProxy<AppRouter>;

/** A version as the list shows it: when it was kept, and how long its text was. */
export type VersionSummary = { id: string; createdAt: string; subject: string; bodyLength: number };

/** A whole version: what the author restores. */
export type VersionFull = { id: string; createdAt: string; subject: string; body: string; labels: Array<string>; slug: string };

/**
 * The author's versions of one post, newest first. The server keeps at most POST_VERSIONS_PAGE.max
 * per post, so one page holds them all; a `nextCursor` (never set today) would be the next page.
 */
export const versionsOptions = (trpc: Trpc, postId: string) =>
  trpc.post.versions.queryOptions({ id: postId, limit: POST_VERSIONS_PAGE.max });

export const versionOptions = (trpc: Trpc, postId: string, id: string) =>
  trpc.post.version.queryOptions({ postId, id });

export function useVersions(postId: string | null) {
  const trpc = useTRPC();
  return useQuery({ ...versionsOptions(trpc, postId ?? ""), enabled: Boolean(postId) });
}

export function useVersion(postId: string | null, id: string | null) {
  const trpc = useTRPC();
  return useQuery({ ...versionOptions(trpc, postId ?? "", id ?? ""), enabled: Boolean(postId && id) });
}

/** The post as the server has it now: the "atual" the history compares against. */
export function useCurrentPost(postId: string | null) {
  const trpc = useTRPC();
  return useQuery({ ...trpc.post.adminById.queryOptions({ id: postId ?? "" }), enabled: Boolean(postId) });
}

/** Restoring writes the current state as a version first, then refreshes every post query. */
export function useRestoreVersion() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  return useMutation(
    trpc.post.restoreVersion.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries(trpc.post.pathFilter()),
    }),
  );
}

export type DiffLine = { type: "same" | "add" | "del"; text: string };

/** Above this many lines a side, a line-by-line comparison is not worth its cost: the caller says so. */
const DIFF_LINES_MAX = 1500;

/**
 * Line diff by longest common subsequence. Returns null when either text is too long to compare
 * here (the caller then shows the text whole instead of a diff).
 */
export function lineDiff(before: string, after: string): Array<DiffLine> | null {
  const a = before.split("\n");
  const b = after.split("\n");
  if (a.length > DIFF_LINES_MAX || b.length > DIFF_LINES_MAX) {
    return null;
  }
  const width = b.length + 1;
  // table[i * width + j]: the LCS length of a[i..] and b[j..]
  const table = new Uint16Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i * width + j] =
        a[i] === b[j]
          ? table[(i + 1) * width + j + 1]! + 1
          : Math.max(table[(i + 1) * width + j]!, table[i * width + j + 1]!);
    }
  }
  const out: Array<DiffLine> = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push({ type: "same", text: a[i]! });
      i += 1;
      j += 1;
    } else if (table[(i + 1) * width + j]! >= table[i * width + j + 1]!) {
      out.push({ type: "del", text: a[i]! });
      i += 1;
    } else {
      out.push({ type: "add", text: b[j]! });
      j += 1;
    }
  }
  while (i < a.length) {
    out.push({ type: "del", text: a[i]! });
    i += 1;
  }
  while (j < b.length) {
    out.push({ type: "add", text: b[j]! });
    j += 1;
  }
  return out;
}
