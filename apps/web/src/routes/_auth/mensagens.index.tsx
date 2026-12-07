import { Link, createFileRoute } from "@tanstack/react-router";

import { dayOf } from "@/lib/posts";
import { INBOX_LIMIT, useInbox, useUnreadCount } from "@/lib/messages-admin";

export const Route = createFileRoute("/_auth/mensagens/")({
  head: () => ({ meta: [{ title: "Mensagens" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(
        context.trpc.message.list.queryOptions({ limit: INBOX_LIMIT }),
      ),
      context.queryClient.ensureQueryData(context.trpc.message.unreadCount.queryOptions()),
    ]),
  component: Inbox,
});

function Inbox() {
  const { data } = useInbox();
  const { data: unread } = useUnreadCount();
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
      <header className="flex items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">Mensagens</h1>
        <p className="text-sm text-muted-foreground" data-testid="unread-count">
          {unread === 0 ? "Tudo lido" : `${unread} não ${unread === 1 ? "lida" : "lidas"}`}
        </p>
      </header>
      {data.items.length === 0 ? (
        <p className="text-muted-foreground">Nenhuma mensagem ainda.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {data.items.map((message) => (
            <li key={message.id}>
              <Link
                to="/mensagens/$id"
                params={{ id: message.id }}
                data-unread={message.readAt ? undefined : ""}
                className="block px-4 py-3 hover:bg-muted"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className={`truncate ${message.readAt ? "" : "font-semibold"}`}>
                    {message.readAt ? null : (
                      <span
                        aria-label="Não lida"
                        className="mr-2 inline-block size-2 rounded-full bg-primary align-middle"
                      />
                    )}
                    {message.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {dayOf(message.createdAt as unknown as string)}
                  </span>
                </span>
                <span className="block truncate text-sm">{message.subject}</span>
                <span className="block truncate text-xs text-muted-foreground">{message.excerpt}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data.nextCursor ? (
        <p className="text-sm text-muted-foreground" data-testid="inbox-truncated">
          Mostrando as {INBOX_LIMIT} mais recentes. Apague as lidas para chegar às mais antigas.
        </p>
      ) : null}
    </div>
  );
}
