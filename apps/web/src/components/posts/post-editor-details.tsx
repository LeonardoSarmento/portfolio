import { AttachmentsField, CoverField } from "@/components/posts/post-attachments";
import { PostEditorDelete } from "@/components/posts/post-editor-delete";
import { PostEditorLabelsField } from "@/components/posts/post-editor-labels-field";
import { PostEditorSlugField } from "@/components/posts/post-editor-slug-field";
import { fld, lbl } from "@/components/posts/post-editor-styles";
import type { LabelFieldModel } from "@/lib/use-post-form";

/** The side panel on a desktop (and the details under the text on a phone): status, address, labels, cover, preview, attachments, checklist, delete. */
export function PostEditorDetails({
  phone,
  existing,
  published,
  subject,
  body,
  slug,
  slugChanged,
  slugError,
  onSlugChange,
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
  slug: string;
  slugChanged: boolean;
  slugError?: string;
  onSlugChange: (value: string) => void;
  labels: LabelFieldModel;
  postId: string | null;
  ensureSaved: () => Promise<string | null>;
  afterAttachments: () => void;
  busy: boolean;
  onDelete: () => void;
}) {
  return (
    <aside aria-label="Detalhes do e-mail" className="border-line flex w-full max-md:hidden flex-none flex-col gap-[18px] border-t bg-[#0d0d0d] px-[18px] pt-[18px] pb-7 lg:w-[320px] lg:overflow-y-auto lg:border-t-0 lg:border-l">
      <div className="font-display text-[15px] font-extrabold">Detalhes do e-mail</div>
      <div>
        <span className={lbl}>Status</span>
        <span className="sr-only" data-testid="status">{published ? "Publicado" : "Rascunho"}</span>
        <div className="bg-field-2 border-line-2 flex gap-0.5 rounded-[10px] border p-[3px] text-[13px]" aria-hidden="true">
          <span className={`flex-1 rounded-[7px] py-1.5 text-center ${published ? "text-dim" : "bg-line"}`}>Rascunho</span>
          <span title="Agendamento em breve" className="text-dim flex-1 py-1.5 text-center">Agendado</span>
          <span className={`flex-1 rounded-[7px] py-1.5 text-center ${published ? "bg-line" : "text-dim"}`}>Publicado</span>
        </div>
      </div>
      <div><span className={lbl}>De → Para</span><div className={fld}>Leonardo Sarmento → Todos os leitores</div></div>
      <PostEditorSlugField value={slug} changed={slugChanged} error={slugError} onChange={onSlugChange} />
      <div><span className={lbl}>Data de envio</span><div className={fld}>{new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" }).format(new Date())} · agora</div></div>
      <PostEditorLabelsField labels={labels} />
      {phone ? null : <CoverField postId={postId} ensureId={ensureSaved} />}
      <div>
        <span className={lbl}>Prévia na lista <span className="float-right tracking-normal">{Math.min(body.replaceAll(/\s+/g, " ").trim().length, 120)} / 120</span></span>
        <div className={`${fld} min-h-14 leading-normal`}>{body.replaceAll(/\s+/g, " ").trim().slice(0, 120) || "A prévia aparece aqui."}</div>
      </div>
      {phone ? null : <AttachmentsField postId={postId} ensureId={ensureSaved} onIdle={afterAttachments} />}
      <div className="border-line border-t pt-3.5">
        <span className={lbl}>Pronto para publicar</span>
        <div className="flex flex-col gap-2 text-[13px]">
          <div className="flex items-center gap-2"><span className={subject.trim() ? "text-signal" : "text-dim"}>{subject.trim() ? "✓" : "○"}</span>Assunto</div>
          <div className="flex items-center gap-2"><span className={labels.list.length > 0 ? "text-signal" : "text-dim"}>{labels.list.length > 0 ? "✓" : "○"}</span>Pelo menos uma label</div>
          <div className="flex items-center gap-2 text-[#fbbf24]"><span>!</span>Sem capa (opcional)</div>
        </div>
      </div>
      {existing ? <PostEditorDelete busy={busy} onDelete={onDelete} /> : null}
    </aside>
  );
}
