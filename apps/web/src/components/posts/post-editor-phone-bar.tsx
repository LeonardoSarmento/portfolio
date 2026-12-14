import { Link } from "@tanstack/react-router";

import { PathIcon } from "@/components/ui/path-icon";
import { phoneSavedText } from "@/lib/post-draft";
import type { SaveState } from "@/lib/post-draft";
import { useI18n } from "@/i18n/react";

/** Phone (board 29 and 30): a slim bar with close, the state and Publicar or Salvar. */
export function PostEditorPhoneBar({
  published,
  busy,
  dirty,
  saveState,
  onSave,
  onRequestPublish,
}: {
  published: boolean;
  busy: boolean;
  dirty: boolean;
  saveState: SaveState;
  onSave: () => void;
  onRequestPublish: () => void;
}) {
  const { t, locale } = useI18n();
  return (
    <header className="border-line flex items-center gap-1 border-b px-2 py-2.5 md:hidden">
      <Link to="/rascunhos" aria-label={t("editor.closeEditor")} className="flex size-11 items-center justify-center rounded-xl active:scale-[0.97]"><PathIcon d="M6 6l12 12M18 6L6 18" size={22} strokeWidth={2} /></Link>
      <span role="status" aria-live="polite" className={`flex min-w-0 flex-1 items-center gap-1.5 text-[13px] ${saveState.kind === "failed" ? "text-[#f87171]" : "text-dim"}`}>
        {saveState.kind === "failed" ? <PathIcon d="M12 3a9 9 0 100 18 9 9 0 000-18zM12 8v5M12 16.5v.5" size={15} strokeWidth={2} /> : <i aria-hidden="true" className={`size-1.5 flex-none rounded-full ${published ? "bg-signal" : "bg-[#fbbf24]"}`} />}
        <span className="truncate">{saveState.kind === "failed" ? t("editor.phoneFailed") : `${published ? t("editor.publishedStatus") : t("editor.draft")} · ${phoneSavedText(saveState, dirty, t, locale)}`}</span>
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={() => (published ? onSave() : onRequestPublish())}
        className="bg-cta h-10 rounded-[10px] px-4 text-sm font-semibold text-white active:scale-[0.97] disabled:opacity-50"
      >
        {published ? t("editor.save") : t("editor.publish")}
      </button>
    </header>
  );
}
