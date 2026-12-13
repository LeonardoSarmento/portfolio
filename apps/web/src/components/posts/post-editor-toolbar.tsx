import { Button } from "@portfolio/ui/components/button";
import { Link } from "@tanstack/react-router";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";

import { BotAvatar } from "@/components/ui/bot-avatar";
import { PathIcon } from "@/components/ui/path-icon";
import type { Mode } from "@/lib/post-draft";
import { useT } from "@/i18n/react";
import type { TextKey } from "@/i18n/translate";

const barButton = "h-9 shrink-0 rounded-lg px-3.5 text-[13px] active:scale-[0.97]";
const modes: Array<[Mode, TextKey]> = [["visual", "editor.modeEdit"], ["markdown", "editor.modeMarkdown"], ["preview", "editor.modePreview"]];

/** Desktop header: the trail back to the drafts, the save state and history, the mode switch, and the save and publish buttons. */
export function PostEditorToolbar({
  existing,
  subject,
  saveText,
  postId,
  published,
  mode,
  onModeChange,
  busy,
  onOpenVersions,
  onUnpublish,
  onPublish,
}: {
  /** Whether the post is already saved under an address (the editor was opened on it). */
  existing: boolean;
  subject: string;
  saveText: string;
  postId: string | null;
  published: boolean;
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  busy: boolean;
  onOpenVersions: () => void;
  onUnpublish: () => void;
  onPublish: () => void;
}) {
  const t = useT();
  return (
    <header className="border-line flex flex-wrap items-center gap-2.5 border-b px-5 py-2.5 max-md:hidden lg:flex-nowrap lg:overflow-hidden">
      <Link to="/rascunhos" className="text-dim shrink-0 text-[13px] hover:underline">{t("editor.draftsCrumb")}</Link>
      <span aria-hidden="true" className="text-dim shrink-0 max-xl:hidden">/</span>
      <span className="max-w-[14rem] max-xl:hidden min-w-[3rem] shrink truncate text-[13px]" title={subject}>{subject || (existing ? t("editor.untitled") : t("editor.newPost"))}</span>
      <span title={t("editor.authorOnlyTip")} className="border-line-2 text-dim ml-1.5 inline-flex shrink-0 items-center max-xl:hidden gap-1.5 rounded-full border px-2 py-0.5 text-[11px] whitespace-nowrap">
        <PathIcon d="M5 11h14v9H5zM8 11V8a4 4 0 018 0v3" size={11} strokeWidth={2} /><span className="max-2xl:sr-only">{t("editor.authorOnly")}</span>
      </span>
      <span className="border-line-2 text-dim ml-2 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-xs whitespace-nowrap">
        <span className="max-xl:hidden"><BotAvatar size={18} still /></span>
        <span role="status" aria-live="polite" data-testid="save-status" className="max-w-[13rem] truncate max-xl:max-w-[8rem]" title={saveText}>{saveText}</span>
        <button
          type="button"
          onClick={onOpenVersions}
          disabled={!postId}
          title={postId ? t("editor.versionsTitle") : t("editor.versionsNeedSave")}
          className="hover:text-foreground shrink-0 disabled:cursor-not-allowed disabled:opacity-40"
        >
          · {t("editor.history")}
        </button>
      </span>
      <span className="min-w-0 flex-1" />
      <ToggleGroup
        aria-label={t("editor.modeAria")}
        deselectable={false}
        value={[mode]}
        onValueChange={([next]) => next && onModeChange(next as Mode)}
        className="bg-field-2 border-line-2 relative flex shrink-0 rounded-[10px] border p-[3px]"
      >
        <span data-pill aria-hidden="true" className="bg-line absolute top-[3px] left-[3px] h-[30px] w-[88px] rounded-[7px] transition-transform duration-200 ease-[cubic-bezier(0.77,0,0.175,1)]" style={{ transform: `translateX(${modes.findIndex(([m]) => m === mode) * 88}px)` }} />
        {modes.map(([m, text]) => (
          <Toggle key={m} value={m} aria-label={t(text)} className={`relative h-[30px] w-[88px] rounded-[7px] bg-transparent text-[13px] ${mode === m ? "text-foreground" : "text-dim"}`}>{t(text)}</Toggle>
        ))}
      </ToggleGroup>
      <Button
        type="submit"
        variant="outline"
        disabled={busy}
        data-agent-confirm={published ? "Atualiza o post que está no ar, visível a qualquer visitante" : undefined}
        className={`${barButton} border-line-3 bg-transparent`}
      >
        {published ? t("editor.saveChanges") : t("editor.saveDraft")}
      </Button>
      {published ? (
        <Button type="button" disabled={busy} data-agent-confirm="Tira o post do ar: visitantes deixam de vê-lo" onClick={() => void onUnpublish()} className={`${barButton} bg-cta px-4 font-semibold text-white hover:bg-cta/90`}>{t("editor.unpublish")}</Button>
      ) : (
        <Button type="button" disabled={busy} data-agent-confirm="Publica o post no site para qualquer visitante" onClick={() => void onPublish()} className={`${barButton} bg-cta px-4 font-semibold text-white hover:bg-cta/90`}>{t("editor.publish")}</Button>
      )}
    </header>
  );
}
