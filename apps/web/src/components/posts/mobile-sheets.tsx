import { toast } from "@portfolio/ui/components/toast";
import { outlineOf, readingMinutes } from "@portfolio/ui/lib/markdown-outline";
import { Link, useNavigate } from "@tanstack/react-router";

import { Checkbox, CheckboxGroup } from "@portfolio/ui/components/checkbox";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PathIcon } from "@/components/ui/path-icon";
import { PeriodFilter } from "@/components/posts/period-filter";
import { toggleReadLater, useReadLater } from "@/lib/library";
import { archive, toggleStar, unarchive, useTriage } from "@/lib/list-state";
import { useDates, useI18n } from "@/i18n/react";
import { usePublicAttachments } from "@/lib/attachments";
import { dayOf } from "@/lib/posts";
import { cn } from "@/lib/utils";

const act = "flex min-h-[52px] items-center gap-3.5 px-1 text-[15px] text-foreground";
const squareLabel = "text-soft flex flex-col items-center gap-1.5 text-xs";
const square = "bg-snack border-line-2 flex size-14 items-center justify-center rounded-2xl border text-foreground";

type Post = { slug: string; subject: string; body: string; labels: Array<string>; publishedAt: string | null };

/** Design 13: the "⋯" sheet of the phone reading screen. */
export function ActionsSheet({ open, onClose, post, onAttachments, onPanel }: { open: boolean; onClose: () => void; post: Post; onAttachments: () => void; onPanel: (p: "sumario" | "texto" | "compartilhar") => void }) {
  const navigate = useNavigate();
  const { t, } = useI18n();
  const { longDay } = useDates();
  const triage = useTriage();
  const starred = triage.isStarred(post.slug);
  const archived = triage.isArchived(post.slug);
  const readLater = useReadLater().has(post.slug);
  // The post's real attachments (the cover is not one the reader opens).
  const attachments = (usePublicAttachments(post.slug).data ?? []).filter((a) => a.kind !== "cover").length;
  const sections = outlineOf(post.body).filter((i) => i.depth === 2);
  const label = post.labels[0];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.replace(/[?&]acoes=true/, ""));
      toast.success(t("common.linkCopied"));
    } catch {
      toast.error(t("common.copyLinkFailed"));
    }
    onClose();
  };
  return (
    <BottomSheet open={open} onClose={onClose} label={t("reader.actionsLabel")}>
      <div className="border-line mb-4 flex items-center gap-3 border-b pb-4">
        <div className="bg-line font-display flex size-10 flex-none items-center justify-center rounded-full font-extrabold">LS</div>
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{post.subject}</div>
          <div className="text-dim text-xs">{longDay(dayOf(post.publishedAt))} · {t("reader.minutesRead", readingMinutes(post.body))}</div>
        </div>
      </div>
      <div className="mb-[18px] grid grid-cols-4 gap-2">
        <button type="button" onClick={() => onPanel("compartilhar")} className={squareLabel}>
          <span className={square}><PathIcon d="M4 12v8h16v-8M12 3v13M7 8l5-5 5 5" size={22} /></span>{t("reader.shareShort")}
        </button>
        <button type="button" onClick={copy} className={squareLabel}>
          <span className={square}><PathIcon d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1" size={22} /></span>{t("reader.copyLink")}
        </button>
        <button type="button" onClick={() => toggleStar(post.slug)} aria-pressed={starred} className={squareLabel}>
          <span className={square}><PathIcon d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z" size={22} fill={starred ? "currentColor" : "none"} className={starred ? "text-signal" : ""} /></span>{t("reader.star")}
        </button>
        <button type="button" onClick={() => { if (archived) { unarchive(post.slug); toast.success(t("reader.restoredToast")); onClose(); return; } archive(post.slug); toast.success(t("reader.archivedToast"), { action: { label: t("reader.undo"), onAction: () => unarchive(post.slug) } }); onClose(); void navigate({ to: "/posts", search: {} }); }} aria-pressed={archived} className={squareLabel}>
          <span className={square}><PathIcon d="M3 4h18v5H3zM5 9v10h14V9M10 13h4" size={22} /></span>{archived ? t("reader.unarchive") : t("reader.archive")}
        </button>
      </div>
      <div className="border-line border-t">
        <button type="button" onClick={() => { toggleReadLater(post.slug); toast.success(readLater ? t("reader.removedReadLater") : t("reader.savedReadLater")); onClose(); }} className={`${act} border-line w-full border-b text-left`}>
          <PathIcon d="M6 3h12v18l-6-4-6 4z" size={20} className="text-dim" fill={readLater ? "currentColor" : "none"} />
          <span className="flex-1">{t("nav.readLater")}</span><span className="text-dim text-[13px]">{readLater ? t("reader.saved") : ""}</span>
        </button>
        <button type="button" onClick={() => { onClose(); onAttachments(); }} className={`${act} border-line w-full border-b text-left`}>
          <PathIcon d="M21 12l-9 9a6 6 0 01-9-9l9-9a4 4 0 016 6l-9 9a2 2 0 01-3-3l8-8" size={20} className="text-dim" />
          <span className="flex-1">{t("reader.viewAttachments")}</span><span className="text-dim text-[13px]">{attachments}</span>
        </button>
        <button type="button" onClick={() => onPanel("sumario")} className={`${act} border-line w-full border-b text-left`}>
          <PathIcon d="M4 6h16M4 12h10M4 18h7" size={20} className="text-dim" />
          <span className="flex-1">{t("reader.goToSection")}</span><span className="text-dim text-[13px]">{sections.length}</span>
        </button>
        <button type="button" onClick={() => onPanel("texto")} className={`${act} border-line w-full border-b text-left`}>
          <PathIcon d="M4 7h16M7 7v12M17 7v12M4 19h16" size={20} className="text-dim" />
          <span className="flex-1">{t("reader.adjustText")}</span>
        </button>
        {label ? (
          <Link to="/posts" search={{ labels: label }} onClick={onClose} className={act}>
            <PathIcon d="M3 12V3h9l9 9-9 9z" size={20} className="text-dim" />
            <span className="flex-1">{t("reader.morePostsWith", label)}</span>
          </Link>
        ) : null}
      </div>
      <button type="button" onClick={onClose} className="border-line-3 mt-3.5 flex h-[52px] w-full items-center justify-center rounded-[14px] border text-[15px] font-semibold">{t("common.cancel")}</button>
    </BottomSheet>
  );
}

export type Sort = "recent" | "old" | "short";

const optRow = "flex min-h-12 items-center gap-3 text-[15px]";

/** Design 12: the phone filter and sort sheet. Labels (AND), period, sort and "só não lidos", all applied at once. */
export function FilterSheet({
  open,
  onClose,
  labels,
  selected,
  onLabels,
  de,
  ate,
  onPeriod,
  sort,
  onSort,
  unreadOnly,
  onUnreadOnly,
  count,
  onClear,
}: {
  open: boolean;
  onClose: () => void;
  /** Every label of the list, with how many posts have it. */
  labels: Array<[string, number]>;
  /** The labels chosen; a post must have all of them. */
  selected: Array<string>;
  onLabels: (labels: Array<string>) => void;
  de?: string;
  ate?: string;
  onPeriod: (de: string | undefined, ate: string | undefined) => void;
  sort: Sort;
  onSort: (s: Sort) => void;
  unreadOnly: boolean;
  onUnreadOnly: (v: boolean) => void;
  count: number;
  onClear: () => void;
}) {
  const { t } = useI18n();
  const sorts: Array<[Sort, string]> = [["recent", t("reader.filter.recent")], ["old", t("reader.filter.old")], ["short", t("reader.filter.short")]];
  const head = "text-faint mb-2.5 block text-[11px] font-semibold tracking-[0.08em] uppercase";
  return (
    <BottomSheet open={open} onClose={onClose} label={t("inbox.filterAndSort")}>
      <div className="mb-[18px] flex items-center">
        <h2 className="font-display m-0 flex-1 text-xl font-extrabold">{t("inbox.filterAndSort")}</h2>
        <button type="button" onClick={onClear} className="text-signal-soft flex min-h-11 items-center px-1 text-sm font-semibold">{t("common.clear")}</button>
      </div>
      <span id="filtro-labels" className={head}>{t("reader.filter.labels")}</span>
      <p className="text-dim m-0 mb-2.5 text-[13px] leading-snug">{t("reader.filter.labelsHint")}</p>
      <CheckboxGroup aria-labelledby="filtro-labels" value={selected} onValueChange={(next) => onLabels(next)} className="mb-[22px] flex flex-col">
        {labels.map(([name, n]) => (
          <label key={name} className="border-line flex min-h-11 items-center gap-3 border-b text-[15px]">
            <Checkbox value={name} />
            <span className="flex-1">{name}</span>
            <span className="text-dim text-xs">{n}</span>
          </label>
        ))}
      </CheckboxGroup>
      <span id="filtro-periodo" className={head}>{t("reader.filter.period")}</span>
      <div role="group" aria-labelledby="filtro-periodo" className="mb-[22px]">
        <PeriodFilter de={de} ate={ate} onChange={onPeriod} />
      </div>
      <span className={head}>{t("reader.filter.sortBy")}</span>
      {/* Segmented control (board 12): real radios underneath, so the keyboard and screen readers keep the group. */}
      <div role="radiogroup" aria-label={t("reader.filter.sortBy")} className="border-line-3 bg-field mb-[22px] flex gap-0.5 rounded-xl border p-0.5">
        {sorts.map(([id, text]) => (
          <label
            key={id}
            className={cn(
              "has-[:focus-visible]:outline-signal flex min-h-11 flex-1 items-center justify-center rounded-[10px] px-1 text-center text-[13px] leading-tight has-[:focus-visible]:outline-2",
              sort === id ? "bg-line-3 text-foreground font-semibold" : "text-dim",
            )}
          >
            <input type="radio" name="sort" checked={sort === id} onChange={() => onSort(id)} className="sr-only" />
            {text}
          </label>
        ))}
      </div>
      <label className={`${optRow} border-line mb-[18px] border-t`}>
        <span className="flex-1">{t("reader.filter.onlyUnread")}</span>
        <button type="button" role="switch" aria-checked={unreadOnly} aria-label={t("reader.filter.onlyUnread")} onClick={() => onUnreadOnly(!unreadOnly)} className={cn("relative h-7 w-[46px] flex-none rounded-full", unreadOnly ? "bg-cta" : "bg-line-3")}>
          <span className={cn("absolute top-[3px] left-0 size-[22px] rounded-full bg-white transition-transform", unreadOnly ? "translate-x-[21px]" : "translate-x-[3px]")} />
        </button>
      </label>
      <button type="button" onClick={onClose} className="bg-cta flex h-[52px] w-full items-center justify-center rounded-[14px] text-[15px] font-semibold text-white">
        {t("reader.filter.show", count)}
      </button>
    </BottomSheet>
  );
}
