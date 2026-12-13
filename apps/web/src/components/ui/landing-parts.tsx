import { BotAvatar } from "@/components/ui/bot-avatar";
import { useT } from "@/i18n/react";

export const landingHeading = "text-faint m-0 mb-3 text-[11px] font-semibold tracking-[0.08em] uppercase";
/** The wrapper both landing panes share: a centred column that lays its grids out by its own width. */
export const landingWrap = "@container mx-auto flex w-full max-w-[860px] flex-col gap-8 px-5 py-8 md:px-10";

const bubble = "border-line-2 bg-card text-soft relative max-w-[460px] rounded-2xl rounded-bl-sm border px-4 py-3 text-[14px] leading-relaxed";

/** The companion and the line it says, on top of whatever the pane offers instead of an open item. */
export function Intro({ title }: { title: string }) {
  const t = useT();
  return (
    <div className="flex items-end gap-3">
      <BotAvatar size={64} mood="happy" label={t("states.companion")} />
      <p className={bubble}>{title}</p>
    </div>
  );
}
