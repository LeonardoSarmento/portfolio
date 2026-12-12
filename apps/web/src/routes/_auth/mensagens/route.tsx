import { createFileRoute } from "@tanstack/react-router";

import { MessagesLayout, MessagesPending } from "@/components/messages/messages-view";
import { INBOX_LIMIT } from "@/lib/messages-admin";

export const Route = createFileRoute("/_auth/mensagens")({
  head: () => ({ meta: [{ title: "Mensagens" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(context.trpc.message.list.queryOptions({ limit: INBOX_LIMIT })),
      context.queryClient.ensureQueryData(context.trpc.message.unreadCount.queryOptions()),
    ]),
  pendingComponent: MessagesPending,
  component: MessagesLayout,
});
