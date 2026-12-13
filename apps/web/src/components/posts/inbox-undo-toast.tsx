import { ICON, PathIcon } from "@/components/ui/path-icon";
import { useT } from "@/i18n/react";

/** Phone: "Post arquivado" with a five-second "Desfazer" (see useArchiveUndo). */
export function InboxUndoToast({ onUndo }: { onUndo: () => void }) {
  const t = useT();
  return (
    <div role="status" className="bg-snack border-line-3 absolute inset-x-3 bottom-[88px] z-10 flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm shadow-[0_12px_30px_rgba(0,0,0,.5)] md:hidden">
      <span className="text-signal-soft flex"><PathIcon d={ICON.archive} size={18} strokeWidth={2} /></span>
      <span className="flex-1">{t("inbox.archivedToast")}</span>
      <button
        type="button"
        onClick={onUndo}
        className="text-signal-soft min-h-11 px-2 font-semibold"
      >
        {t("inbox.undo")}
      </button>
    </div>
  );
}
