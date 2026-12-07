import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";

import { useTRPC } from "@/utils/trpc";

export const INBOX_LIMIT = 50;

export function useInbox() {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.message.list.queryOptions({ limit: INBOX_LIMIT }));
}

/** The real number of unread messages, not just those on the loaded page. */
export function useUnreadCount() {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.message.unreadCount.queryOptions());
}

export function useInboxMessage(id: string) {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.message.byId.queryOptions({ id }));
}

/** Every inbox write refreshes every inbox query (list, one message, unread count): the server decides (ADR 0015). */
export function useMessageMutations() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries(trpc.message.pathFilter());
  return {
    setRead: useMutation(trpc.message.setRead.mutationOptions({ onSuccess: refresh })),
    remove: useMutation(
      trpc.message.delete.mutationOptions({
        // Only the list and the count: the deleted message's own query is dropped by `forget`
        // once its page is closed, or the open page would refetch it into a "not found".
        onSuccess: () =>
          Promise.all([
            queryClient.invalidateQueries(trpc.message.list.pathFilter()),
            queryClient.invalidateQueries(trpc.message.unreadCount.pathFilter()),
          ]),
      }),
    ),
    forget: (id: string) => queryClient.removeQueries(trpc.message.byId.queryFilter({ id })),
  };
}
