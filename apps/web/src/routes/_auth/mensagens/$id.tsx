import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { initialsOf } from "@/components/messages/messages-view";
import { NotFound } from "@/components/ui/not-found";
import { PathIcon } from "@/components/ui/path-icon";
import { useDates, useT } from "@/i18n/react";
import { createTranslate } from "@/i18n/translate";
import { useInboxMessage, useMessageMutations } from "@/lib/messages-admin";
import { isNotFound } from "@/lib/posts";

export const Route = createFileRoute("/_auth/mensagens/$id")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("messages.pageTitle") }] }),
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
      <NotFoundMessage />
    </div>
  ),
  component: MessageView,
});

function NotFoundMessage() {
  const t = useT();
  return <NotFound title={t("messages.notFound")} hint={t("messages.notFoundHint")} />;
}

const bar = "text-dim flex size-9 items-center justify-center rounded-lg active:scale-[0.95] hover:[@media(hover:hover)]:bg-row-hover hover:[@media(hover:hover)]:text-foreground";

// Design 37: the open message. Reading it marks it as read; "Responder por e-mail" opens the reader's
// own mail app (the site never sends replies). There is no archive: the inbox only reads and deletes.
function MessageView() {
  const t = useT(); const { messageTime } = useDates();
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
      <div data-ambient-inset className="border-line text-dim flex items-center gap-1.5 border-b px-4 py-2 text-[13px] md:px-6">
        <Link to="/mensagens" className="hover:underline"><span className="md:hidden">← </span>{t("messages.title")}</Link>
        <span aria-hidden="true" className="max-md:hidden">/</span>
        <span className="text-foreground min-w-0 flex-1 truncate max-md:hidden">{message.subject}</span>
        <span className="flex-1 md:hidden" />
        <button type="button" aria-label={t("messages.markUnread")} title={t("messages.markUnread")} onClick={unread} className={bar}><PathIcon d="M12 3a9 9 0 100 18 9 9 0 000-18z" size={18} /></button>
        <button type="button" aria-label={t("messages.deleteMessage")} title={t("messages.delete")} onClick={() => setConfirming(true)} className={`${bar} text-[#f87171]`}><PathIcon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" size={18} /></button>
      </div>
      <div className="max-w-[780px] px-5 py-8 md:px-12">
        <h1 className="font-display m-0 mb-6 text-[28px] leading-tight font-extrabold break-words">{message.subject}</h1>
        <div className="mb-6 flex items-center gap-3.5">
          <span aria-hidden="true" className="bg-line font-display flex size-11 flex-none items-center justify-center rounded-full text-sm font-extrabold">{initialsOf(message.name)}</span>
          <div className="min-w-0">
            <div className="font-semibold break-words">{message.name}</div>
            <div className="text-dim text-[13px] break-words">
              <a className="underline" href={`mailto:${message.email}`}>{message.email}</a> · {messageTime(new Date(message.createdAt as unknown as string))}
            </div>
          </div>
        </div>
        {/* Plain text from a stranger: never rendered as HTML or Markdown. */}
        <p className="font-serif m-0 text-[17px] leading-[1.7] break-words whitespace-pre-wrap" data-testid="message-body">{message.body}</p>
        <div className="border-line mt-8 flex flex-wrap items-center gap-2.5 border-t pt-6">
          <a href={reply} className="bg-cta inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">
            <PathIcon d="M3 6h18v12H3zM3 7l9 7 9-7" size={16} />{t("messages.replyByEmail")}
          </a>
          <button type="button" onClick={unread} className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-[13px] active:scale-[0.97]">{t("messages.markUnread")}</button>
          {confirming ? (
            <>
              <button type="button" onClick={del} className="inline-flex h-10 items-center rounded-lg bg-destructive px-4 text-[13px] font-semibold text-white active:scale-[0.97]">{t("messages.confirmDelete")}</button>
              <button type="button" onClick={() => setConfirming(false)} className="text-dim inline-flex h-10 items-center rounded-lg px-3 text-[13px]">{t("messages.cancel")}</button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="text-dim inline-flex h-10 items-center rounded-lg px-3 text-[13px] hover:underline">{t("messages.delete")}</button>
          )}
        </div>
        <p className="text-faint mt-3 mb-0 text-xs">{t("messages.replyNote")}</p>
        {failed ? (
          <p role="alert" className="text-destructive mt-3 text-sm">{t("messages.deleteFailed")}</p>
        ) : null}
      </div>
    </article>
  );
}
