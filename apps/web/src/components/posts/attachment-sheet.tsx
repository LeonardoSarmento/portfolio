import { Image } from "@portfolio/ui/components/image";
import { toast } from "@portfolio/ui/components/toast";
import { Skeleton } from "@portfolio/ui/components/skeleton";
import { useEffect, useRef, useState } from "react";

import { PathIcon } from "@/components/ui/path-icon";
import { formatSize, isImageName, isInlineText, usePublicAttachments } from "@/lib/attachments";
import type { Attachment } from "@/lib/attachments";
import { useI18n } from "@/i18n/react";

const sheetButton = "border-line-2 text-soft flex size-9 items-center justify-center rounded-[10px] border active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-signal outline-none";
const head = "text-faint mb-2 block text-[11px] font-semibold tracking-[0.08em] uppercase";

/** What the reader can see of a text file: loaded for the page's text only, never rendered as markup. */
type Text = { url: string; status: "loading" } | { url: string; status: "ready"; body: string } | { url: string; status: "error" };

/**
 * Design 09: an attachment of the post in a 560 px side sheet. The open attachment's id lives in the
 * URL (?anexo=). Images show inline; small text files are read here; the rest downloads.
 */
export function AttachmentSheet({ slug, id, onClose, onSelect }: { slug: string; id?: string; onClose: () => void; onSelect: (id: string) => void }) {
  const { t, locale } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const { data } = usePublicAttachments(slug);
  const files = (data ?? []).filter((a) => a.kind !== "cover");
  const index = files.findIndex((a) => a.id === id);
  const current: Attachment | undefined = index >= 0 ? files[index] : undefined;
  const open = Boolean(current);
  const [text, setText] = useState<Text | null>(null);
  const textUrl = current && isInlineText(current) ? current.url : null;

  useEffect(() => {
    const el = dialog.current;
    if (!el) {return;}
    if (open && !el.open) {
      el.showModal();
      el.focus({ preventScroll: true });
    }
    if (!open && el.open) {el.close();}
  }, [open]);

  // Loads the text of a small text file; a stale answer (another attachment chosen meanwhile) is dropped.
  useEffect(() => {
    if (!textUrl) {
      return;
    }
    let alive = true;
    setText({ url: textUrl, status: "loading" });
    fetch(textUrl, { credentials: "include" })
      .then((response) => {
        if (!response.ok) {
          throw new Error(String(response.status));
        }
        return response.text();
      })
      .then((body) => alive && setText({ url: textUrl, status: "ready", body }))
      .catch(() => alive && setText({ url: textUrl, status: "error" }));
    return () => {
      alive = false;
    };
  }, [textUrl]);

  const shownText = text && textUrl && text.url === textUrl ? text : null;

  const step = (delta: number) => {
    const next = files[(index + delta + files.length) % files.length];
    if (next) {onSelect(next.id);}
  };
  const copy = async () => {
    if (shownText?.status !== "ready") {return;}
    try {
      await navigator.clipboard.writeText(shownText.body);
      toast.success(t("reader.attachment.textCopied"));
    } catch {
      toast.error(t("reader.attachment.copyFailed"));
    }
  };
  const extension = current?.name.includes(".") ? (current.name.split(".").pop() ?? "").toUpperCase() : "ARQUIVO";

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label={current ? t("reader.attachment.named", current.name) : t("reader.attachment.label")}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) {onClose();}
      }}
      className="dark outline-none side-sheet bg-[#111111] text-foreground border-l-[#2a2a2a] font-ui m-0 ml-auto h-svh max-h-none w-full max-w-[560px] border-l p-0 backdrop:bg-black/60"
    >
      {current ? (
        <div className="flex h-full flex-col">
          <header className="border-line flex items-center gap-3 border-b px-[22px] py-[18px]">
            <span className="border-callout-line bg-[#0f2417] text-signal-soft flex size-10 flex-none items-center justify-center rounded-[10px] border">
              <PathIcon d={isImageName(current.name) ? "M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4" : "M7 3h7l5 5v13H7zM14 3v5h5"} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display m-0 truncate text-lg font-extrabold" title={current.name}>{current.name}</h2>
              <div className="text-dim mt-0.5 text-xs">{t("reader.attachmentOf", index + 1, files.length)} · {extension} · {formatSize(current.size, locale)}</div>
            </div>
            {files.length > 1 ? (
              <>
                <button type="button" aria-label={t("reader.attachment.previous")} onClick={() => step(-1)} className={sheetButton}><PathIcon d="M15 5l-7 7 7 7" size={16} strokeWidth={2} /></button>
                <button type="button" aria-label={t("reader.attachment.next")} onClick={() => step(1)} className={sheetButton}><PathIcon d="M9 5l7 7-7 7" size={16} strokeWidth={2} /></button>
              </>
            ) : null}
            <button type="button" aria-label={t("common.close")} onClick={onClose} className={sheetButton}><PathIcon d="M6 6l12 12M18 6L6 18" size={16} strokeWidth={2.2} /></button>
          </header>

          <div className="flex flex-1 flex-col gap-[18px] overflow-y-auto px-[22px] py-5">
            {isImageName(current.name) ? (
              <Image src={current.url} alt={current.name} className="border-line max-h-[60vh] w-full rounded-xl border bg-[#171717] object-contain" />
            ) : textUrl ? (
              <div className="border-line overflow-hidden rounded-xl border bg-[#0c0c0c]">
                <div className="text-dim border-b border-b-[#222] px-3 py-2 text-xs">{current.name}</div>
                {shownText?.status === "ready" ? (
                  <pre className="m-0 overflow-x-auto px-3 py-3.5 font-mono text-[12.5px] leading-[1.75] whitespace-pre-wrap break-words text-soft">{shownText.body}</pre>
                ) : shownText?.status === "error" ? (
                  <p className="text-dim m-0 px-3 py-4 text-sm">{t("reader.attachment.loadFailed")}</p>
                ) : (
                  <div className="p-3" role="status" aria-label={t("reader.attachment.loading")}><Skeleton className="h-32 w-full rounded-md" /></div>
                )}
              </div>
            ) : (
              <p className="text-dim m-0 text-sm leading-normal">{t("reader.attachment.noPreview")}</p>
            )}

            {files.length > 1 ? (
              <div>
                <span className={head}>{t("reader.attachment.others")}</span>
                {files.filter((a) => a.id !== current.id).map((a) => (
                  <button key={a.id} type="button" onClick={() => onSelect(a.id)} className="border-line text-foreground mb-1.5 flex w-full items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-left text-[13px]">
                    <span className="flex-1 truncate">{a.name}</span>
                    <span className="text-dim flex-none text-xs">{formatSize(a.size, locale)}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <footer className="border-line flex gap-2.5 border-t border-t-[#222] bg-side px-[22px] pt-3.5 pb-[18px]">
            {shownText?.status === "ready" ? (
              <button type="button" onClick={() => void copy()} className="border-line-2 text-foreground flex h-10 flex-1 items-center justify-center rounded-[10px] border text-[13px] active:scale-[0.97]">{t("reader.attachment.copyText")}</button>
            ) : null}
            <a
              href={current.url}
              download={current.name}
              target={isImageName(current.name) ? "_blank" : undefined}
              rel="noopener"
              className="bg-cta flex h-10 flex-1 items-center justify-center rounded-[10px] text-[13px] font-semibold text-white no-underline active:scale-[0.97]"
            >
              {isImageName(current.name) ? t("reader.attachment.openImage") : t("reader.attachment.download")}
            </a>
          </footer>
        </div>
      ) : null}
    </dialog>
  );
}
