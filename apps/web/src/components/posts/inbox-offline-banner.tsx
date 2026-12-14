import { PathIcon } from "@/components/ui/path-icon";
import { useT } from "@/i18n/react";

/** Phone: shown when there is no connection; the list then holds what is saved on this device. */
export function InboxOfflineBanner() {
  const t = useT();
  return (
    <div role="status" className="bg-warn-bg border-warn-line text-warn-soft mx-4 mb-2.5 flex items-center gap-2.5 rounded-[10px] border px-3 py-2.5 text-[13px] leading-snug md:hidden">
      <PathIcon d="M3 3l18 18M7 18a5 5 0 01-.5-9.9A6 6 0 0116 7M19 18a4 4 0 00.6-7.9" size={18} strokeWidth={2} />
      <span className="flex-1">{t("inbox.offline")}</span>
    </div>
  );
}
