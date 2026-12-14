import { Link, createFileRoute } from "@tanstack/react-router";

import { BotAvatar } from "@/components/ui/bot-avatar";
import { useDates, useT } from "@/i18n/react";
import { useInbox, useUnreadCount } from "@/lib/messages-admin";

export const Route = createFileRoute("/_auth/mensagens/")({
  component: Empty,
});

/** Nothing open yet: how the inbox stands, and the way into the newest unread message. */
function Empty() {
  const t = useT(); const { whenShort } = useDates();
  const { data } = useInbox();
  const { data: unread } = useUnreadCount();
  const items = data.items;
  const newestUnread = items.find((message) => !message.readAt);
  return (
    <div className="m-auto flex max-w-[420px] flex-col items-center gap-3 px-6 py-12 text-center">
      <BotAvatar size={72} mood="happy" />
      <p className="m-0 text-[15px] leading-relaxed">
        {items.length === 0
          ? t("messages.none")
          : unread > 0
            ? unread === 1 ? t("messages.youHaveOne") : t("messages.youHave", unread)
            : t("messages.allCaughtUp")}
      </p>
      {newestUnread ? (
        <Link to="/mensagens/$id" params={{ id: newestUnread.id }} className="bg-cta inline-flex h-9 items-center rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">
          {t("messages.readNewest")}
        </Link>
      ) : null}
      {newestUnread ? <p className="text-dim m-0 text-xs">{newestUnread.name} · {newestUnread.subject} · {whenShort(newestUnread.createdAt)}</p> : null}
      {items.length > 0 ? <p className="text-faint m-0 text-xs">{t("messages.orPick")}</p> : null}
    </div>
  );
}
