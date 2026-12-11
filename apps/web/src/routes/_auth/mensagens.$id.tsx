import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { initialsOf } from "@/components/messages-view";
import { NotFound } from "@/components/not-found";
import { PathIcon } from "@/components/path-icon";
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

const bar = "text-dim flex size-9 items-center justify-center rounded-lg active:scale-[0.95] hover:[@media(hover:hover)]:bg-row-hover hover:[@media(hover:hover)]:text-foreground";

// Design 37: the open message. Reading it marks it as read; "Responder por e-mail" opens the reader's
// own mail app (the site never sends replies). There is no archive: the inbox only reads and deletes.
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

  const unread = () => setRead.mutate({ id: message.id, read: false }, { onSuccess: () => void navigate({ to: "/mensagens" }) });
  const del = () =>
    remove.mutate(
      { id: message.id },
      {
        onSuccess: async () => {
          await navigate({ to: "/mensagens" });
          forget(message.id);
        },
        onError: () => setFailed(true),
      },
    );
  const reply = `mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`;

  return (
    <article className="flex min-w-0 flex-1 flex-col">
      <div className="border-line text-dim flex items-center gap-1.5 border-b px-4 py-2 text-[13px] md:px-6">
        <Link to="/mensagens" className="hover:underline"><span className="md:hidden">← </span>Mensagens</Link>
        <span aria-hidden="true" className="max-md:hidden">/</span>
        <span className="text-foreground min-w-0 flex-1 truncate max-md:hidden">{message.subject}</span>
        <span className="flex-1 md:hidden" />
        <button type="button" aria-label="Marcar como não lida" title="Marcar como não lida" onClick={unread} className={bar}><PathIcon d="M12 3a9 9 0 100 18 9 9 0 000-18z" size={18} /></button>
        <button type="button" aria-label="Excluir mensagem" title="Excluir" onClick={() => setConfirming(true)} className={`${bar} text-[#f87171]`}><PathIcon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" size={18} /></button>
      </div>
      <div className="max-w-[780px] px-5 py-8 md:px-12">
        <h1 className="font-display m-0 mb-6 text-[28px] leading-tight font-extrabold break-words">{message.subject}</h1>
        <div className="mb-6 flex items-center gap-3.5">
          <span aria-hidden="true" className="bg-line font-display flex size-11 flex-none items-center justify-center rounded-full text-sm font-extrabold">{initialsOf(message.name)}</span>
          <div className="min-w-0">
            <div className="font-semibold break-words">{message.name}</div>
            <div className="text-dim text-[13px] break-words">
              <a className="underline" href={`mailto:${message.email}`}>{message.email}</a> · {when.format(new Date(message.createdAt as unknown as string))}
            </div>
          </div>
        </div>
        {/* Plain text from a stranger: never rendered as HTML or Markdown. */}
        <p className="font-serif m-0 text-[17px] leading-[1.7] break-words whitespace-pre-wrap" data-testid="message-body">{message.body}</p>
        <div className="border-line mt-8 flex flex-wrap items-center gap-2.5 border-t pt-6">
          <a href={reply} className="bg-cta inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">
            <PathIcon d="M3 6h18v12H3zM3 7l9 7 9-7" size={16} />Responder por e-mail
          </a>
          <button type="button" onClick={unread} className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-[13px] active:scale-[0.97]">Marcar como não lida</button>
          {confirming ? (
            <>
              <button type="button" onClick={del} className="inline-flex h-10 items-center rounded-lg bg-destructive px-4 text-[13px] font-semibold text-white active:scale-[0.97]">Confirmar exclusão</button>
              <button type="button" onClick={() => setConfirming(false)} className="text-dim inline-flex h-10 items-center rounded-lg px-3 text-[13px]">Cancelar</button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="text-dim inline-flex h-10 items-center rounded-lg px-3 text-[13px] hover:underline">Excluir</button>
          )}
        </div>
        <p className="text-faint mt-3 mb-0 text-xs">A resposta abre seu app de e-mail. O site não envia respostas.</p>
        {failed ? (
          <p role="alert" className="text-destructive mt-3 text-sm">Não foi possível excluir agora. Tente de novo em instantes.</p>
        ) : null}
      </div>
    </article>
  );
}
