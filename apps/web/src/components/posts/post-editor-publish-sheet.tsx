import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useT } from "@/i18n/react";

/** The phone's confirmation before a first publish: shows the address the post will have. */
export function PostEditorPublishSheet({
  open,
  slug,
  busy,
  onClose,
  onPublish,
}: {
  open: boolean;
  slug: string;
  busy: boolean;
  onClose: () => void;
  onPublish: () => void;
}) {
  const t = useT();
  return (
    <BottomSheet open={open} onClose={onClose} label={t("editor.publishNow")}>
      <h2 className="font-display m-0 mb-2 text-xl font-extrabold">{t("editor.publishNow")}</h2>
      <p className="text-dim m-0 mb-5 leading-relaxed">{t("editor.publishText", slug.trim() || "…")}</p>
      <div className="flex flex-col gap-3">
        <button
          type="button"
          disabled={busy}
          data-agent-confirm="Publica o post no site para qualquer visitante"
          onClick={() => { onClose(); void onPublish(); }}
          className="bg-cta h-[52px] rounded-xl text-base font-semibold text-white active:scale-[0.97] disabled:opacity-50"
        >{t("editor.publish")}</button>
        <button type="button" onClick={onClose} className="border-line-3 h-[52px] rounded-xl border text-base active:scale-[0.97]">{t("editor.keepEditing")}</button>
      </div>
    </BottomSheet>
  );
}
