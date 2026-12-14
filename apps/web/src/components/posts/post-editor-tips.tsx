import { markSeen } from "@/lib/first-visit";
import { useT } from "@/i18n/react";

/** The keyboard tips strip above the editor, shown until the author dismisses it. */
export function PostEditorTips() {
  const t = useT();
  return (
    <div role="note" data-testid="editor-tips" className="border-callout-line bg-callout text-signal-softer flex items-center max-md:hidden gap-3 border-b px-5 py-2 text-xs">
      <span className="min-w-0 flex-1 leading-normal">
        <b className="font-semibold">{t("editor.tipsTitle")}</b>{" "}
        <kbd className="font-ui">Ctrl B</kbd> {t("editor.tipBold")} · <kbd className="font-ui">Ctrl I</kbd> {t("editor.tipItalic")} · <kbd className="font-ui">Ctrl E</kbd> {t("editor.tipCode")} · <kbd className="font-ui">/</kbd> {t("editor.tipSlash")} · {t("editor.tipAutosave")}
      </span>
      <button type="button" onClick={() => markSeen("editor-tips")} className="border-callout-line shrink-0 rounded-md border px-2.5 py-1 hover:bg-white/5">{t("editor.gotIt")}</button>
    </div>
  );
}
