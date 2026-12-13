import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";

import { PathIcon } from "@/components/ui/path-icon";
import { useT } from "@/i18n/react";

const TRASH = "M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6";

/**
 * "Excluir este post?": what a full swipe on a row asks. Nothing is deleted before the red button; closing it any
 * other way (Cancelar, Esc, a tap outside) keeps the post.
 */
export function DeletePostDialog({
  subject,
  pending,
  failed,
  onCancel,
  onConfirm,
}: {
  /** The post to delete; null keeps the dialog closed. */
  subject: string | null;
  pending: boolean;
  failed: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useT();
  return (
    <AlertDialog open={subject !== null} onOpenChange={(open) => { if (!open && !pending) {onCancel();} }}>
      <AlertDialogBackdrop />
      <AlertDialogContent className="bg-popover fixed top-1/2 left-1/2 w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-5 text-sm shadow-xl">
        <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-red-500/15 text-red-400"><PathIcon d={TRASH} size={22} strokeWidth={1.8} /></span>
        <AlertDialogTitle className="font-display m-0 mb-1.5 text-lg leading-snug font-extrabold">{t("postTools.delete.title")}</AlertDialogTitle>
        <AlertDialogDescription className="text-dim m-0 mb-5 leading-relaxed">
          <b className="text-foreground font-semibold">{subject}</b>{t("postTools.delete.text")}
        </AlertDialogDescription>
        {failed ? <p role="alert" className="m-0 mb-4 text-xs text-red-400">{t("postTools.delete.failed")}</p> : null}
        <div className="flex gap-2.5">
          <AlertDialogClose className="border-line-3 h-11 flex-1 rounded-xl border text-[13px] font-semibold" disabled={pending} onClick={onCancel}>
            {t("postTools.delete.cancel")}
          </AlertDialogClose>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            data-agent-confirm="Exclui o post definitivamente"
            className="h-11 flex-1 rounded-xl bg-red-600 text-[13px] font-semibold text-white disabled:opacity-60"
          >
            {pending ? t("postTools.delete.deleting") : t("postTools.delete.confirm")}
          </button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
