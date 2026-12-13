import { BotAvatar } from "@/components/ui/bot-avatar";
import { PULL_AT } from "@/lib/use-pull-to-refresh";
import { useT } from "@/i18n/react";

/** Phone: the strip that grows as the list is pulled, then says "Atualizando…" while it refreshes. */
export function InboxPullIndicator({ pull, refreshing, dragging }: { pull: number; refreshing: boolean; dragging: boolean }) {
  const t = useT();
  if (!(refreshing || pull > 0)) {return null;}
  return (
    <div
      aria-live="polite"
      className="bg-side border-line text-soft flex shrink-0 items-center justify-center gap-3 overflow-hidden border-b text-sm md:hidden"
      style={{ height: refreshing ? 76 : Math.min(pull, 76), transition: dragging ? "none" : "height 200ms cubic-bezier(.23,1,.32,1)" }}
    >
      <BotAvatar size={40} state={refreshing ? "working" : "idle"} />
      {refreshing ? t("inbox.refreshing") : pull >= PULL_AT ? t("inbox.release") : t("inbox.pull")}
    </div>
  );
}
