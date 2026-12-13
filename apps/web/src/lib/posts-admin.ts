import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";

import { createTranslate } from "@/i18n/translate";
import type { Translate } from "@/i18n/translate";
import { useTRPC } from "@/utils/trpc";

export const ADMIN_LIST_LIMIT = 50;

/** The author's whole list, drafts included. */
export function useAdminPosts() {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.post.adminList.queryOptions({ limit: ADMIN_LIST_LIMIT }));
}

export function useAdminPost(id: string) {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.post.adminById.queryOptions({ id }));
}

/**
 * Every write refreshes every post query (public list, public post, admin list, admin post): the
 * author can be looking at any of them next, and the server is the only source of truth (ADR 0015).
 */
export function usePostMutations() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries(trpc.post.pathFilter());
  const options = { onSuccess: refresh } as const;
  return {
    create: useMutation(trpc.post.create.mutationOptions(options)),
    update: useMutation(trpc.post.update.mutationOptions(options)),
    publish: useMutation(trpc.post.publish.mutationOptions(options)),
    unpublish: useMutation(trpc.post.unpublish.mutationOptions(options)),
    remove: useMutation(
      trpc.post.delete.mutationOptions({
        onSuccess: async (_result, { id }) => {
          // The post is gone: forget its query instead of refetching it into a "not found".
          queryClient.removeQueries(trpc.post.adminById.queryFilter({ id }));
          await refresh();
        },
      }),
    ),
  };
}

const PT = createTranslate("pt-BR");

/** Maps a failed save to a message for the author; the server's own text is only used when it is ours. */
export function saveErrorMessage(error: unknown, t: Translate = PT) {
  if (error instanceof TRPCClientError) {
    const code = error.data?.code;
    if (code === "CONFLICT") {return t("editor.slugTaken");}
    if (code === "FORBIDDEN") {return t("editor.forbidden");}
    if (code === "UNAUTHORIZED") {return t("editor.sessionExpired");}
    if (code === "NOT_FOUND") {return t("editor.postGone");}
  }
  return t("editor.saveFailed");
}

/** Whether the save failed because the address is taken (the one failure that belongs to a field). */
export const isSlugTaken = (error: unknown) => error instanceof TRPCClientError && error.data?.code === "CONFLICT";
