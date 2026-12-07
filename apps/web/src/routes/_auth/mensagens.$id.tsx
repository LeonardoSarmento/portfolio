import { Button } from "@portfolio/ui/components/button";
import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { NotFound } from "@/components/not-found";
import { useInboxMessage, useMessageMutations } from "@/lib/messages-admin";
import { isNotFound } from "@/lib/posts";

export const Route = createFileRoute("/_auth/mensagens/$id")({
  head: () => ({ meta: [{ title: "Mensagem" }] }),
  loader: async ({ context, params }) => {
    try {
      await context.queryClient.ensureQueryData(
        context.trpc.message.byId.queryOptions({ id: params.id }),
      );
    } catch (error) {
      if (isNotFound(error) || (error as { data?: { code?: string } }).data?.code === "BAD_REQUEST") {
        throw notFound();
      }
      throw error;
    }
  },
  notFoundComponent: () => (
    <div className="p-6">
      <NotFound title="Mensagem não encontrada" hint="Ela não existe ou foi excluída." />
    </div>
  ),
  component: MessageView,
});

const when = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

function MessageView() {
  const { id } = Route.useParams();
  const { data: message } = useInboxMessage(id);
  const { setRead, remove, forget } = useMessageMutations();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);

  // Opening a message reads it, once per message: marking it unread again must stick.
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (opened.current !== message.id) {
      opened.current = message.id;
      if (!message.readAt) {
        setRead.mutate({ id: message.id, read: true });
      }
    }
  }, [message.id, message.readAt, setRead]);

  return (
    <article className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
      <Link to="/mensagens" className="text-sm text-muted-foreground hover:underline">
        ← Mensagens
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold break-words">{message.subject}</h1>
        <p className="text-sm text-muted-foreground">
          {message.name} ·{" "}
          <a className="underline" href={`mailto:${message.email}`}>
            {message.email}
          </a>{" "}
          · {when.format(new Date(message.createdAt as unknown as string))}
        </p>
      </header>
      {/* Plain text from a stranger: never rendered as HTML or Markdown. */}
      <p className="rounded-md border p-4 break-words whitespace-pre-wrap" data-testid="message-body">
        {message.body}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button render={<a href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`} />}>
          Responder
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => setRead.mutate({ id: message.id, read: false }, { onSuccess: () => void navigate({ to: "/mensagens" }) })}
        >
          Marcar como não lida
        </Button>
        {confirming ? (
          <>
            <Button
              type="button"
              variant="destructive"
              onClick={() =>
                remove.mutate(
                  { id: message.id },
                  {
                    onSuccess: async () => {
                      await navigate({ to: "/mensagens" });
                      forget(message.id);
                    },
                    onError: () => setFailed(true),
                  },
                )
              }
            >
              Confirmar exclusão
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>
              Cancelar
            </Button>
          </>
        ) : (
          <Button type="button" variant="ghost" onClick={() => setConfirming(true)}>
            Excluir
          </Button>
        )}
      </div>
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível excluir agora. Tente de novo em instantes.
        </p>
      ) : null}
    </article>
  );
}
