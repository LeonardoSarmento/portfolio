import { useT } from "@/i18n/react";
import { BotAvatar } from "@/components/ui/bot-avatar";

/**
 * The pending page of every screen: the companion at work and a thin bar that runs back and forth, centred in
 * the panel. It fades in after a beat (a fast load never flashes it) and, under "reduce motion", stands still.
 * The router shows it after 200 ms and keeps it at least 400 ms (router.tsx), so it never blinks in and out.
 */
export default function Loader({ label }: { label?: string }) {
  const t = useT();
  const text = label ?? t("states.loading");
  return (
    <div role="status" aria-live="polite" className="loader-enter flex h-full min-h-[60vh] flex-col items-center justify-center gap-5 px-6">
      <div className="bg-side border-line flex size-24 items-center justify-center rounded-3xl border shadow-[0_8px_32px_-12px_rgba(0,0,0,0.6)]">
        <BotAvatar size={64} state="working" />
      </div>
      <div className="flex flex-col items-center gap-3">
        <span className="bg-line-2 relative block h-1 w-36 overflow-hidden rounded-full" aria-hidden="true">
          <span className="loader-bar bg-cta absolute inset-y-0 left-0 w-1/3 rounded-full" />
        </span>
        <span className="text-dim text-[13px]">{text}</span>
      </div>
    </div>
  );
}
