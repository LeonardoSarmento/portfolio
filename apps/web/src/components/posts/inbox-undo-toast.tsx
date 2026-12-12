import { ICON, PathIcon } from "@/components/ui/path-icon";

/** Phone: "Post arquivado" with a five-second "Desfazer" (see useArchiveUndo). */
export function InboxUndoToast({ onUndo }: { onUndo: () => void }) {
  return (
    <div role="status" className="bg-snack border-line-3 absolute inset-x-3 bottom-[88px] z-10 flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm shadow-[0_12px_30px_rgba(0,0,0,.5)] md:hidden">
      <span className="text-signal-soft flex"><PathIcon d={ICON.archive} size={18} strokeWidth={2} /></span>
      <span className="flex-1">Post arquivado</span>
      <button
        type="button"
        onClick={onUndo}
        className="text-signal-soft min-h-11 px-2 font-semibold"
      >
        Desfazer
      </button>
    </div>
  );
}
