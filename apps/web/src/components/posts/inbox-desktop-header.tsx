import { useT } from "@/i18n/react";
import { cn } from "@/lib/utils";

/** Desktop header of the list: the title and the "Não lidos" switch. */
export function InboxDesktopHeader({ unreadOnly, onToggleUnread }: { unreadOnly: boolean; onToggleUnread: () => void }) {
  const t = useT();
  return (
    <header className="border-line hidden items-center gap-2 border-b px-4 py-3.5 md:flex">
      <h2 className="font-display m-0 flex-1 text-lg font-extrabold">{t("inbox.title")}</h2>
      <label className="text-dim flex cursor-pointer items-center gap-2 text-xs">
        {t("inbox.unreadSwitch")}
        <button
          type="button"
          role="switch"
          aria-checked={unreadOnly}
          aria-label={t("inbox.showOnlyUnread")}
          onClick={onToggleUnread}
          className={cn("relative inline-block h-[18px] w-[30px] rounded-[9px] transition-colors", unreadOnly ? "bg-cta" : "bg-line-3")}
        >
          <span className={cn("absolute top-0.5 left-0.5 size-3.5 rounded-full bg-foreground transition-transform duration-150", unreadOnly && "translate-x-3")} />
        </button>
      </label>
    </header>
  );
}
