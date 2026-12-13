import { Link } from "@tanstack/react-router";

import { PathIcon, ICON } from "@/components/ui/path-icon";
import type { InboxFiltro, InboxTab } from "@/lib/use-inbox-filters";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/react";

/** Phone: the tabs Todos, Não lidas and Favoritos (board 07), and the active label filter with a way to clear it. */
export function InboxPhoneTabs({
  tab,
  onPickTab,
  unreadCount,
  labelList,
  filtro,
}: {
  tab: InboxTab;
  onPickTab: (tab: InboxTab) => void;
  unreadCount: number;
  labelList: Array<string>;
  filtro: InboxFiltro;
}) {
  const t = useT();
  return (
    <div role="tablist" className="border-line flex gap-5 border-b px-4 md:hidden">
      {([["all", t("inbox.tabAll")], ["unread", t("inbox.tabUnread")], ["starred", t("inbox.tabStarred")]] as const).map(([id, text]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={tab === id}
          onClick={() => onPickTab(id)}
          className={cn("-mb-px flex min-h-11 items-center gap-1.5 border-b-2 text-sm", tab === id ? "border-signal font-semibold" : "text-dim border-transparent")}
        >
          {text}
          {id === "unread" ? <span className="text-faint text-xs font-normal">{unreadCount}</span> : null}
        </button>
      ))}
      {labelList.length > 0 ? (
        <Link
          to="/posts"
          search={{ ...filtro, labels: undefined }}
          aria-label={t("inbox.removeTopics", labelList.join(", "))}
          className="text-signal-soft ml-auto flex min-h-11 min-w-0 items-center gap-1 text-xs"
        >
          <span className="truncate">{labelList.join(", ")}</span> <PathIcon d={ICON.close} size={12} strokeWidth={2} />
        </Link>
      ) : null}
    </div>
  );
}
