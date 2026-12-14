import { AttachmentsField, CoverField } from "@/components/posts/post-attachments";
import { PostEditorDelete } from "@/components/posts/post-editor-delete";
import { PostEditorLabelsField } from "@/components/posts/post-editor-labels-field";
import { PostEditorSlugField } from "@/components/posts/post-editor-slug-field";
import { fld, lbl } from "@/components/posts/post-editor-styles";
import type { LabelFieldModel, PostForm } from "@/lib/use-post-form";
import { useI18n } from "@/i18n/react";

/** The side panel on a desktop (and the details under the text on a phone): status, address, labels, cover, preview, attachments, checklist, delete. */
export function PostEditorDetails({
  phone,
  existing,
  published,
  subject,
  body,
  form,
  slugChanged,
  slugError,
  labels,
  postId,
  ensureSaved,
  afterAttachments,
  busy,
  onDelete,
}: {
  /** On a phone the cover and attachments sit under the text instead, so they are not rendered here. */
  phone: boolean;
  /** The post is already saved: it can be deleted. */
  existing: boolean;
  published: boolean;
  subject: string;
  body: string;
  form: PostForm;
  slugChanged: boolean;
  slugError?: string;
  labels: LabelFieldModel;
  postId: string | null;
  ensureSaved: () => Promise<string | null>;
  afterAttachments: () => void;
  busy: boolean;
  onDelete: () => void;
}) {
  const { t, locale } = useI18n();
  return (
    <aside aria-label={t("editor.detailsAria")} className="border-line flex w-full max-md:hidden flex-none flex-col gap-[18px] border-t bg-[#0d0d0d] px-[18px] pt-[18px] pb-7 lg:w-[320px] lg:overflow-y-auto lg:border-t-0 lg:border-l">
      <div className="font-display text-[15px] font-extrabold">{t("editor.detailsAria")}</div>
      <div>
        <span className={lbl}>{t("editor.status")}</span>
        <span className="sr-only" data-testid="status">{published ? t("editor.publishedStatus") : t("editor.draft")}</span>
        <div className="bg-field-2 border-line-2 flex gap-0.5 rounded-[10px] border p-[3px] text-[13px]" aria-hidden="true">
          <span className={`flex-1 rounded-[7px] py-1.5 text-center ${published ? "text-dim" : "bg-line"}`}>{t("editor.draft")}</span>
          <span title={t("editor.scheduledSoon")} className="text-dim flex-1 py-1.5 text-center">{t("editor.scheduled")}</span>
          <span className={`flex-1 rounded-[7px] py-1.5 text-center ${published ? "bg-line" : "text-dim"}`}>{t("editor.publishedStatus")}</span>
        </div>
      </div>
      <div><span className={lbl}>{t("editor.fromTo")}</span><div className={fld}>Leonardo Sarmento → {t("editor.toAll")}</div></div>
      <PostEditorSlugField form={form} changed={slugChanged} error={slugError} />
      <div><span className={lbl}>{t("editor.sendDate")}</span><div className={fld}>{new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date())} · {t("editor.now")}</div></div>
      <PostEditorLabelsField labels={labels} />
      {phone ? null : <CoverField postId={postId} ensureId={ensureSaved} />}
      <div>
        <span className={lbl}>{t("editor.listPreview")} <span className="float-right tracking-normal">{Math.min(body.replaceAll(/\s+/g, " ").trim().length, 120)} / 120</span></span>
        <div className={`${fld} min-h-14 leading-normal`}>{body.replaceAll(/\s+/g, " ").trim().slice(0, 120) || t("editor.previewEmpty")}</div>
      </div>
      {phone ? null : <AttachmentsField postId={postId} ensureId={ensureSaved} onIdle={afterAttachments} />}
      <div className="border-line border-t pt-3.5">
        <span className={lbl}>{t("editor.ready")}</span>
        <div className="flex flex-col gap-2 text-[13px]">
          <div className="flex items-center gap-2"><span className={subject.trim() ? "text-signal" : "text-dim"}>{subject.trim() ? "✓" : "○"}</span>{t("editor.subject")}</div>
          <div className="flex items-center gap-2"><span className={labels.list.length > 0 ? "text-signal" : "text-dim"}>{labels.list.length > 0 ? "✓" : "○"}</span>{t("editor.oneLabel")}</div>
          <div className="flex items-center gap-2 text-[#fbbf24]"><span>!</span>{t("editor.noCover")}</div>
        </div>
      </div>
      {existing ? <PostEditorDelete busy={busy} onDelete={onDelete} /> : null}
    </aside>
  );
}
