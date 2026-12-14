import { Link, Outlet, useParams } from "@tanstack/react-router";
import { useState } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { BotAvatar } from "@/components/ui/bot-avatar";
import { MenuButton } from "@/components/layout/mobile-nav";
import { ListSkeleton } from "@/components/ui/states";
import { useDates, useT } from "@/i18n/react";
import { INBOX_LIMIT, useInbox, useUnreadCount } from "@/lib/messages-admin";

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("") || "?";

/**
 * Designs 37 (desktop) and 32 (phone): the author's inbox in two columns, the list with "Todas" and
 * "Não lidas", and the open message beside it (the child route). On a phone only one shows at a time.
 */
export function MessagesLayout() {
  const t = useT(); const { whenShort } = useDates();
  const { data } = useInbox();
  const { data: unread } = useUnreadCount();
  const { id } = useParams({ strict: false }) as { id?: string };
  const [tab, setTab] = useState<"all" | "unread">("all");
  const shown = tab === "unread" ? data.items.filter((m) => !m.readAt) : data.items;

  return (
    <div className="font-ui flex h-full min-h-0 text-sm">
      <section aria-label={t("messages.list")} className={`border-line min-w-0 flex-none flex-col border-r md:flex md:w-[340px] ${id ? "hidden" : "flex w-full"}`}>
        <header className="border-line flex items-center gap-2 border-b px-4 py-3.5">
          <span className="md:hidden"><MenuButton /></span>
          <h1 className="font-display m-0 flex-1 text-lg font-extrabold">{t("messages.title")}</h1>
          <span className="text-dim text-xs" data-testid="unread-count">{unread === 0 ? t("messages.allRead") : t("messages.unreadCount", unread)}</span>
        </header>
        <div role="tablist" aria-label={t("messages.filter")} className="border-line flex gap-4 border-b px-4">
          {(["all", "unread"] as const).map((key) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`h-10 border-0 border-b-2 bg-transparent text-[13px] ${tab === key ? "border-b-signal text-foreground font-semibold" : "text-dim border-b-transparent"}`}>
              {key === "all" ? t("messages.tabAll") : t("messages.tabUnread")} <span className="text-dim font-normal">{key === "all" ? data.items.length : data.items.filter((m) => !m.readAt).length}</span>
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {data.items.length === 0 ? (
            <div className="px-7 py-14 text-center" data-testid="inbox-empty">
              <div className="mb-3.5 flex justify-center"><BotAvatar size={88} state="waiting" /></div>
              <h2 className="font-display m-0 mb-1.5 text-lg font-extrabold">{t("messages.emptyTitle")}</h2>
              <p className="text-dim m-0 leading-relaxed">{t("messages.emptyText")}</p>
            </div>
          ) : shown.length === 0 ? (
            <p className="text-dim px-4 py-6 text-sm">{t("messages.noUnread")}</p>
          ) : (
            <ul className="m-0 list-none p-0">
              {shown.map((message) => {
                const open = message.id === id;
                return (
                  <li key={message.id}>
                    <Link
                      to="/mensagens/$id"
                      params={{ id: message.id }}
                      data-unread={message.readAt ? undefined : ""}
                      aria-current={open ? "page" : undefined}
                      className={`border-line flex flex-col gap-1 border-b px-4 py-3.5 hover:[@media(hover:hover)]:bg-row-hover ${open ? "bg-selected border-l-signal border-l-[3px]" : ""}`}
                    >
                      <span className="flex items-center gap-2">
                        {message.readAt ? null : <span aria-label={t("messages.unreadDot")} className="bg-signal size-2 flex-none rounded-full" />}
                        <b className={`min-w-0 flex-1 truncate ${message.readAt ? "font-normal" : "font-semibold"}`}>{message.name}</b>
                        <span className="text-dim flex-none text-xs">{whenShort(message.createdAt)}</span>
                      </span>
                      <span className={`truncate ${message.readAt ? "" : "font-semibold"}`}>{message.subject}</span>
                      <span className="text-dim line-clamp-2 text-xs leading-normal">{message.excerpt}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {data.nextCursor ? (
            <p className="text-dim px-4 py-4 text-xs" data-testid="inbox-truncated">
              {t("messages.truncated", INBOX_LIMIT)}
            </p>
          ) : null}
        </div>
      </section>

      <main className={`relative isolate min-w-0 flex-1 flex-col overflow-y-auto md:flex ${id ? "flex" : "hidden"}`}>
        <AmbientBackground />
        <Outlet />
      </main>
    </div>
  );
}

/** Design 39, "carregando": the list as a skeleton while the inbox is fetched. */
export function MessagesPending() {
  const t = useT();
  return (
    <div className="font-ui flex h-full min-h-0 text-sm">
      <section aria-label={t("messages.loading")} className="border-line flex w-full flex-none flex-col border-r md:w-[340px]">
        <header className="border-line border-b px-4 py-3.5"><h1 className="font-display m-0 text-lg font-extrabold">{t("messages.title")}</h1></header>
        <ListSkeleton />
      </section>
    </div>
  );
}
