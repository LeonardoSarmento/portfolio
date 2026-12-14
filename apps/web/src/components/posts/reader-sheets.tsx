import { toast } from "@portfolio/ui/components/toast";
import { joinLocale } from "@/i18n/url";
import { useI18n, useT } from "@/i18n/react";
import { outlineOf, readingMinutes } from "@portfolio/ui/lib/markdown-outline";
import { useEffect, useState } from "react";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PathIcon } from "@/components/ui/path-icon";
import { SIZE_MAX, SIZE_MIN, setReaderPrefs, useReaderPrefs } from "@/lib/reader-prefs";
import type { ReaderPrefs } from "@/lib/reader-prefs";

const scroller = () => document.querySelector<HTMLElement>("main");
const rowBase = "flex min-h-[52px] items-center gap-3 px-5 text-left";

/** How far down the post the phone reader is, 0 to 1, and the heading it is in (board 45). */
function whereAmI(ids: Array<string>) {
  const el = scroller();
  const max = el ? el.scrollHeight - el.clientHeight : 0;
  const progress = el && max > 0 ? Math.min(1, el.scrollTop / max) : 0;
  const top = (el?.getBoundingClientRect().top ?? 0) + 96;
  let current = ids[0];
  for (const id of ids) {
    const h = document.getElementById(id);
    if (h && h.getBoundingClientRect().top <= top) {current = id;}
  }
  return { progress, current };
}

/** Minutes per section: the body split at each "##", each read at the reader's own pace (at least one minute). */
function sectionMinutes(body: string) {
  return body
    .split(/^##\s/m)
    .slice(1)
    .map((part) => readingMinutes(part));
}

/** Board 45: the post's outline as a bottom sheet, with how far along the reader is. */
export function TocSheet({ open, onClose, body }: { open: boolean; onClose: () => void; body: string }) {
  const t = useT();
  const items = outlineOf(body).filter((i) => i.depth === 2);
  const minutes = sectionMinutes(body);
  const total = readingMinutes(body);
  const [at, setAt] = useState({ progress: 0, current: items[0]?.id });
  useEffect(() => {
    if (open) {setAt(whereAmI(items.map((i) => i.id)));}
  }, [open]);
  const go = (id: string) => {
    onClose();
    // After the sheet closes, so the scroll is not cancelled by the dialog closing.
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }), 50);
  };
  return (
    <BottomSheet open={open} onClose={onClose} label={t("reader.inThisPost")}>
      <div className="font-display m-0 mb-1.5 text-xl font-extrabold">{t("reader.inThisPost")}</div>
      {items.length === 0 ? (
        <p className="text-dim my-4 text-sm">{t("reader.noSections")}</p>
      ) : (
        <nav aria-label={t("reader.toc")} className="-mx-5 flex flex-col">
          {items.map((item, i) => {
            const on = item.id === at.current;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                aria-current={on ? "location" : undefined}
                className={`${rowBase} ${on ? "bg-selected border-l-signal border-l-[3px] pl-[17px]" : ""}`}
              >
                <span className="text-faint w-[22px] text-xs">{i + 1}</span>
                <span className={`flex-1 ${on ? "font-semibold" : ""}`}>{item.text}</span>
                <span className="text-dim text-xs">{t("reader.minutes", minutes[i] ?? 1)}</span>
              </button>
            );
          })}
        </nav>
      )}
      <div className="text-faint mt-3 text-xs">
        {t("reader.progress", Math.round(at.progress * 100), Math.max(0, Math.ceil(total * (1 - at.progress))))}
      </div>
    </BottomSheet>
  );
}

const seg = (on: boolean) =>
  `flex h-[38px] items-center justify-center rounded-lg text-sm ${on ? "bg-selected font-semibold text-foreground" : "text-dim"}`;
const group = "bg-row-hover border-line grid gap-0.5 rounded-[10px] border p-[3px]";

/** Board 46: font, size and spacing of the phone reader. */
export function TextSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const p = useReaderPrefs();
  const pct = ((p.size - SIZE_MIN) / (SIZE_MAX - SIZE_MIN)) * 100;
  const pick = <K extends keyof ReaderPrefs>(k: K, v: ReaderPrefs[K]) => setReaderPrefs({ [k]: v });
  return (
    <BottomSheet open={open} onClose={onClose} label={t("reader.adjustText")}>
      <div className="font-display m-0 mb-4 text-xl font-extrabold">{t("reader.adjustText")}</div>
      <div className="mb-[18px]">
        <div className="text-dim mb-2 text-xs">{t("reader.font")}</div>
        <div role="group" aria-label={t("reader.font")} className={`${group} grid-cols-2`}>
          <button type="button" aria-pressed={p.font === "serif"} onClick={() => pick("font", "serif")} className={seg(p.font === "serif")}>{t("reader.serif")}</button>
          <button type="button" aria-pressed={p.font === "sans"} onClick={() => pick("font", "sans")} className={seg(p.font === "sans")}>{t("reader.sans")}</button>
        </div>
      </div>
      <div className="mb-[18px]">
        <div className="text-dim mb-2 text-xs">{t("reader.size")}</div>
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="text-dim w-[18px] text-[13px]">A</span>
          <div className="relative flex h-11 flex-1 items-center">
            <div aria-hidden="true" className="bg-line relative h-1 w-full rounded-sm">
              <div className="bg-signal h-full rounded-sm" style={{ width: `${pct}%` }} />
              <span className="border-signal absolute top-1/2 size-[22px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-foreground" style={{ left: `${pct}%` }} />
            </div>
            <input
              type="range"
              aria-label={t("reader.textSize")}
              min={SIZE_MIN}
              max={SIZE_MAX}
              step={1}
              value={p.size}
              onChange={(e) => pick("size", Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
          <span aria-hidden="true" className="w-[22px] text-xl">A</span>
        </div>
      </div>
      <div className="mb-[18px]">
        <div className="text-dim mb-2 text-xs">{t("reader.spacing")}</div>
        <div role="group" aria-label={t("reader.spacing")} className={`${group} grid-cols-3`}>
          {([["compact", t("reader.compact")], ["normal", t("reader.normal")], ["wide", t("reader.wide")]] as const).map(([id, text]) => (
            <button key={id} type="button" aria-pressed={p.leading === id} onClick={() => pick("leading", id)} className={seg(p.leading === id)}>{text}</button>
          ))}
        </div>
      </div>
      <p
        className="border-line bg-side mb-4 rounded-[10px] border p-3.5 text-body-text"
        style={{ fontFamily: p.font === "serif" ? "var(--font-serif)" : "var(--font-ui)", fontSize: p.size, lineHeight: { compact: 1.55, normal: 1.75, wide: 2 }[p.leading] }}
      >
        {t("reader.sample")}
      </p>
      <button type="button" onClick={onClose} className="bg-cta flex h-[52px] w-full items-center justify-center rounded-[14px] text-[15px] font-semibold text-white">{t("common.done")}</button>
    </BottomSheet>
  );
}

/** Board 47: share the post's link. */
export function ShareSheet({ open, onClose, title, path }: { open: boolean; onClose: () => void; title: string; path: string }) {
  const { t, locale } = useI18n();
  // The origin and the share capability only exist in the browser: read them after mount, so the
  // server and the first client render agree.
  const [client, setClient] = useState({ origin: "", canShare: false });
  useEffect(() => setClient({ origin: window.location.origin, canShare: typeof navigator.share === "function" }), []);
  // The link keeps the language the person is reading in.
  const url = `${client.origin}${joinLocale(path, locale)}`;
  const short = url.replace(/^https?:\/\//, "").replace(/[?#].*$/, "");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("common.linkCopied"));
    } catch {
      toast.error(t("common.copyLinkFailed"));
    }
    onClose();
  };
  const share = async () => {
    try {
      await navigator.share({ title, url });
    } catch {
      // The person closed the share dialog: nothing to report.
    }
    onClose();
  };
  const row = `${rowBase} border-line w-full border-b px-1`;
  return (
    <BottomSheet open={open} onClose={onClose} label={t("common.share")}>
      <div className="font-display m-0 mb-1 text-xl font-extrabold">{t("common.share")}</div>
      <div className="border-line mb-2 border-b pb-3.5">
        <div className="truncate font-semibold">{title}</div>
        <div className="text-dim truncate text-[13px]">{short}</div>
      </div>
      <button type="button" onClick={copy} className={row}>
        <PathIcon d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1" size={20} className="text-dim" />
        <span className="flex-1">{t("common.copyLink")}</span>
      </button>
      {client.canShare ? (
        <button type="button" onClick={share} className={row}>
          <PathIcon d="M4 12v8h16v-8M12 3v13M7 8l5-5 5 5" size={20} className="text-dim" />
          <span className="flex-1">{t("reader.shareEllipsis")}</span>
        </button>
      ) : null}
      <a href={url} target="_blank" rel="noreferrer" onClick={onClose} className={row}>
        <PathIcon d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" size={20} className="text-dim" />
        <span className="flex-1">{t("reader.openInBrowser")}</span>
      </a>
      <button type="button" onClick={onClose} className="border-line-3 mt-3.5 flex h-[52px] w-full items-center justify-center rounded-[14px] border text-[15px] font-semibold">{t("common.cancel")}</button>
    </BottomSheet>
  );
}
