import type { ReactNode } from "react";

import { useT } from "@/i18n/react";
import { NotFoundPage } from "@/components/structure/not-found-page";
import { BotAvatar } from "@/components/ui/bot-avatar";

// The states of design 15: empty list, loading, no results, send error, leave warning and 404.
// Each one is a piece the real screens use, and the /design/estados page shows them all together.

export { btnGhost, btnPrimary } from "@/components/ui/button-styles";

/** The list has nothing to show for the current filter. */
export function EmptyListState({ label, onClear }: { label?: string; onClear: ReactNode }) {
  const t = useT();
  return (
    <div className="flex-1 px-7 py-14 text-center">
      <div className="mb-3.5 flex justify-center"><BotAvatar size={88} state="waiting" /></div>
      <h3 className="font-display m-0 mb-1.5 text-lg font-extrabold text-balance">{label ? t("states.emptyLabelTitle") : t("states.emptyTitle")}</h3>
      <p className="text-dim m-0 mb-5 leading-relaxed">
        {label ? t("states.emptyLabelText", label) : t("states.emptyFilter")}
      </p>
      {onClear}
    </div>
  );
}

/** The list while it loads, drawn with the shape of the real rows. */
export function ListSkeleton() {
  const t = useT();
  const bar = (w: string, h: number, extra = "") => <div className={`sk ${extra}`} style={{ width: w, height: h }} />;
  const row = (title: string, lines: Array<[string, number]>, chips = false) => (
    <div className="border-b border-b-[#222] px-4 py-3.5">
      <div className="mb-2.5 flex gap-2">{bar("120px", 12)}<div className="flex-1" />{bar("40px", 12)}</div>
      <div className="mb-2">{bar(title, 14)}</div>
      {lines.map(([w, h], i) => <div key={i} className="mb-1.5">{bar(w, h)}</div>)}
      {chips ? <div className="mt-2.5 flex gap-1.5">{bar("48px", 18, "rounded-full")}{bar("48px", 18, "rounded-full")}</div> : null}
    </div>
  );
  return (
    <div aria-busy="true" aria-label={t("states.loadingList")} className="flex-1">
      {row("86%", [["94%", 11], ["60%", 11]], true)}
      {row("72%", [["90%", 11], ["55%", 11]])}
      {row("80%", [["92%", 11]])}
    </div>
  );
}

/** The global search found nothing. */
export function NoResultsState({ term, suggestions, action }: { term: string; suggestions: Array<ReactNode>; action: ReactNode }) {
  const t = useT();
  return (
    <div className="flex-1 px-[22px] py-7">
      <div className="mb-2.5"><BotAvatar size={56} state="waiting" /></div>
      <div className="mb-1 font-semibold">{t("states.noResults", term)}</div>
      <div className="text-dim mb-4 text-[13px] leading-relaxed">{t("states.noResultsHint")}</div>
      {suggestions.length > 0 ? (
        <>
          <div className="text-faint mb-2 text-[11px] tracking-[0.06em] uppercase">{t("states.try")}</div>
          <div className="mb-[18px] flex flex-wrap gap-1.5">{suggestions}</div>
        </>
      ) : null}
      {action}
    </div>
  );
}

/** The message could not be sent; what was typed is still there. */
export function SendErrorBanner() {
  const t = useT();
  return (
    <div role="alert" className="mb-4 flex gap-3 rounded-[10px] border border-[#7f1d1d] bg-[#220d0d] px-3.5 py-3">
      <BotAvatar size={34} state="blocked" color="#fca5a5" />
      <div className="text-[13px] leading-normal">
        <b className="text-[#fecaca]">{t("states.sendFailed")}</b>{" "}
        <span className="text-soft">{t("states.sendFailedText")}</span>
      </div>
    </div>
  );
}

/** The warning when leaving the editor with unsaved changes. */
export function LeavePrompt({ discard, save }: { discard: ReactNode; save: ReactNode }) {
  const t = useT();
  return (
    <div className="border-line-2 w-full max-w-[330px] rounded-[14px] border bg-card p-5 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
      <div className="mb-2"><BotAvatar size={44} state="waiting" /></div>
      <h3 className="font-display m-0 mb-1.5 text-[17px] font-extrabold">{t("states.leaveTitle")}</h3>
      <p className="text-dim m-0 mb-[18px] text-[13px] leading-normal">{t("states.leaveText")}</p>
      <div className="flex justify-end gap-2">{discard}{save}</div>
    </div>
  );
}

/** A page or record that does not exist, inside a pane (the list beside it stays): the 404 page, without the full-screen height. */
export function NotFoundState({ title, hint }: { title: string; hint?: string }) {
  return <NotFoundPage title={title} hint={hint} className="min-h-0 py-14" />;
}
