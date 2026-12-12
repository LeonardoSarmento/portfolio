import { toast } from "@portfolio/ui/components/toast";
import { Skeleton } from "@portfolio/ui/components/skeleton";
import { useRef, useState } from "react";

import { PathIcon } from "@/components/ui/path-icon";
import {
  ACCEPT,
  type Attachment,
  type AttachmentKind,
  AttachmentError,
  formatSize,
  isImageName,
  problemWith,
  uploadAttachment,
  useAdminAttachments,
  useAttachmentChanges,
} from "@/lib/attachments";
import { cn } from "@/lib/utils";

const label = "text-faint mb-1.5 block text-[11px] tracking-[0.06em] uppercase";
const small = "border-line-2 text-soft inline-flex h-8 items-center rounded-md border px-2.5 text-xs hover:text-foreground focus-visible:ring-2 focus-visible:ring-signal outline-none";
const danger = "border-destructive text-destructive inline-flex h-8 items-center rounded-md border px-2.5 text-xs focus-visible:ring-2 focus-visible:ring-signal outline-none";
const dropzone = "border-line-3 text-dim flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed text-xs hover:border-signal focus-visible:ring-2 focus-visible:ring-signal outline-none";

type Queued = { file: File; kind: AttachmentKind };
type Progress = { name: string; percent: number } | null;
/** A failed send: what to try again (null when the problem is the file itself, so retrying is pointless). */
type Failure = { message: string; retry: Array<Queued> | null } | null;

/** Escapes what Markdown would read as syntax in a file name (a name is text, never markup). */
const escapeLabel = (name: string) => name.replaceAll(/[[\]\\]/g, (char) => `\\${char}`);

/** The Markdown that puts an attachment into the body: an image shows, a file links. */
export function markdownFor(attachment: Pick<Attachment, "name" | "url" | "kind">) {
  const image = attachment.kind === "image" || isImageName(attachment.name);
  return `${image ? "!" : ""}[${escapeLabel(attachment.name)}](${attachment.url})`;
}

/**
 * Sends files one after another for the post. `ensureId` saves the draft first when the post is
 * new (the editor does that), and returns null when the draft cannot be saved yet.
 */
function useSender(ensureId: () => Promise<string | null>, onDone?: () => void) {
  const { refresh } = useAttachmentChanges();
  const [progress, setProgress] = useState<Progress>(null);
  const [failure, setFailure] = useState<Failure>(null);

  async function send(queue: Array<Queued>) {
    setFailure(null);
    const id = await ensureId();
    if (!id) {
      setFailure({
        message: "Complete o assunto e o endereço para salvar o rascunho antes de anexar.",
        retry: queue,
      });
      return;
    }
    let ok = true;
    try {
      for (const [index, item] of queue.entries()) {
        const problem = problemWith(item.file, item.kind);
        if (problem) {
          setFailure({ message: problem, retry: null });
          ok = false;
          break;
        }
        setProgress({ name: item.file.name, percent: 0 });
        try {
          await uploadAttachment({
            postId: id,
            kind: item.kind,
            file: item.file,
            onProgress: (percent) => setProgress({ name: item.file.name, percent }),
          });
        } catch (error) {
          const message = error instanceof AttachmentError ? error.message : "Não foi possível enviar agora. Tente de novo.";
          setFailure({ message, retry: queue.slice(index) });
          ok = false;
          break;
        }
      }
    } finally {
      setProgress(null);
      await refresh();
    }
    if (ok) {
      onDone?.();
    }
  }

  return { send, progress, failure, clearFailure: () => setFailure(null) };
}

function Status({ progress, failure, onRetry, onDismiss }: { progress: Progress; failure: Failure; onRetry: () => void; onDismiss: () => void }) {
  if (progress) {
    return (
      <div className="pt-2 text-xs">
        <div className="text-soft mb-1 truncate" title={progress.name}>Enviando {progress.name} · {progress.percent}%</div>
        <div role="progressbar" aria-label={`Enviando ${progress.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} className="bg-field-2 h-1.5 overflow-hidden rounded-full">
          <div className="bg-signal h-full transition-[width] duration-200" style={{ width: `${progress.percent}%` }} />
        </div>
      </div>
    );
  }
  if (failure) {
    return (
      <div role="alert" className="border-destructive text-destructive mt-2 flex flex-col gap-2 rounded-[10px] border px-3 py-2 text-xs leading-snug">
        <span>{failure.message}</span>
        <div className="flex gap-2">
          {failure.retry ? <button type="button" onClick={onRetry} className={small}>Tentar de novo</button> : null}
          <button type="button" onClick={onDismiss} className={small}>Fechar aviso</button>
        </div>
      </div>
    );
  }
  return null;
}

/** The post's cover: a 16:6 thumbnail with Trocar and Remover, or the drop zone when there is none. */
export function CoverField({ postId, ensureId }: { postId: string | null; ensureId: () => Promise<string | null> }) {
  const { data, isPending, isError, refetch } = useAdminAttachments(postId);
  const cover = data?.find((attachment) => attachment.kind === "cover");
  const input = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const { send, progress, failure, clearFailure } = useSender(ensureId);
  const { remove } = useAttachmentChanges();

  const pick = (files: FileList | null) => {
    const file = files?.[0];
    if (file) {
      void send([{ file, kind: "cover" }]);
    }
  };

  const removeCover = async () => {
    if (!cover) {
      return;
    }
    setRemoveError(null);
    try {
      await remove.mutateAsync(cover.id);
      setConfirming(false);
      toast.success("Capa removida");
    } catch (error) {
      setRemoveError(error instanceof Error ? error.message : "Não foi possível remover a capa.");
    }
  };

  return (
    <div>
      <span className={label}>Capa</span>
      <input
        ref={input}
        id="capa-arquivo"
        type="file"
        accept={ACCEPT}
        aria-label="Arquivo da capa"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          pick(event.target.files);
          event.target.value = "";
        }}
      />
      {postId && isPending ? (
        <Skeleton className="h-24 w-full rounded-[10px]" />
      ) : postId && isError ? (
        <div className="text-dim flex items-center gap-2 text-xs">
          <span>Não foi possível carregar a capa.</span>
          <button type="button" onClick={() => void refetch()} className={small}>Tentar de novo</button>
        </div>
      ) : cover ? (
        <figure className="m-0">
          <img src={cover.url} alt="Capa deste post" className="border-line-3 aspect-[16/6] w-full rounded-[10px] border object-cover" />
          <figcaption className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => input.current?.click()} disabled={progress !== null} className={small}>Trocar capa</button>
            {confirming ? (
              <>
                <button type="button" data-agent-confirm="Remove a capa do post" onClick={() => void removeCover()} disabled={remove.isPending} className={danger}>Confirmar remoção da capa</button>
                <button type="button" onClick={() => setConfirming(false)} className={small}>Cancelar</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className={small}>Remover capa</button>
            )}
          </figcaption>
          {removeError ? <p role="alert" className="text-destructive pt-1 text-xs">{removeError}</p> : null}
        </figure>
      ) : (
        <button
          type="button"
          aria-label="Escolher capa"
          disabled={progress !== null}
          onClick={() => input.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            pick(event.dataTransfer.files);
          }}
          className={cn(dropzone, "h-24")}
        >
          <PathIcon d="M12 16V4M7 9l5-5 5 5M4 20h16" size={20} />
          Arraste ou clique · 16:6
        </button>
      )}
      <Status
        progress={progress}
        failure={failure}
        onRetry={() => failure?.retry && void send(failure.retry)}
        onDismiss={clearFailure}
      />
    </div>
  );
}

/** The post's files and images: a picker or drop zone, then each attachment with its Markdown and Remover. */
export function AttachmentsField({
  postId,
  ensureId,
  onIdle,
}: {
  postId: string | null;
  ensureId: () => Promise<string | null>;
  /** Called after a batch that went through, so the editor can leave a "new" address once it is clean. */
  onIdle?: () => void;
}) {
  const { data, isPending, isError, refetch } = useAdminAttachments(postId);
  const files = (data ?? []).filter((attachment) => attachment.kind !== "cover");
  const input = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const { send, progress, failure, clearFailure } = useSender(ensureId, onIdle);
  const { remove } = useAttachmentChanges();

  const pick = (list: FileList | null) => {
    const queue = Array.from(list ?? []).map((file) => ({ file, kind: isImageName(file.name) ? ("image" as const) : ("file" as const) }));
    if (queue.length > 0) {
      void send(queue);
    }
  };

  const copy = async (attachment: Attachment) => {
    try {
      await navigator.clipboard.writeText(markdownFor(attachment));
      toast.success("Markdown copiado");
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  const removeFile = async (attachment: Attachment) => {
    setRemoveError(null);
    try {
      await remove.mutateAsync(attachment.id);
      setConfirming(null);
      toast.success("Anexo removido");
    } catch (error) {
      setRemoveError(error instanceof Error ? error.message : "Não foi possível remover o anexo.");
    }
  };

  return (
    <div>
      <span className={label}>Anexos</span>
      <input
        ref={input}
        id="anexo-arquivo"
        type="file"
        accept={ACCEPT}
        multiple
        aria-label="Arquivo ou imagem para anexar"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          pick(event.target.files);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={progress !== null}
        onClick={() => input.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          pick(event.dataTransfer.files);
        }}
        className={cn(dropzone, "h-11")}
      >
        + arquivo ou imagem
      </button>
      <Status
        progress={progress}
        failure={failure}
        onRetry={() => failure?.retry && void send(failure.retry)}
        onDismiss={clearFailure}
      />

      <div className="mt-2.5">
        {postId && isPending ? (
          <div className="flex flex-col gap-1.5"><Skeleton className="h-11 w-full rounded-[10px]" /><Skeleton className="h-11 w-full rounded-[10px]" /></div>
        ) : postId && isError ? (
          <div className="text-dim flex items-center gap-2 text-xs">
            <span>Não foi possível carregar os anexos.</span>
            <button type="button" onClick={() => void refetch()} className={small}>Tentar de novo</button>
          </div>
        ) : files.length === 0 ? (
          <p className="text-dim m-0 text-xs">{postId ? "Nenhum anexo ainda." : "Nenhum anexo. O rascunho é salvo no primeiro envio."}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {files.map((attachment) => (
              <li key={attachment.id} className="border-line-2 rounded-[10px] border px-2.5 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-foreground min-w-0 flex-1 truncate text-xs" title={attachment.name}>{attachment.name}</span>
                  <span className="text-dim flex-none text-[11px]">{formatSize(attachment.size)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button type="button" aria-label={`Copiar Markdown de ${attachment.name}`} onClick={() => void copy(attachment)} className={small}>Copiar Markdown</button>
                  <a href={attachment.url} target="_blank" rel="noopener" className={cn(small, "no-underline")}>Abrir</a>
                  {confirming === attachment.id ? (
                    <>
                      <button type="button" data-agent-confirm={`Remove o anexo "${attachment.name}" do post`} onClick={() => void removeFile(attachment)} disabled={remove.isPending} className={danger}>Confirmar remoção</button>
                      <button type="button" onClick={() => setConfirming(null)} className={small}>Cancelar</button>
                    </>
                  ) : (
                    <button type="button" onClick={() => setConfirming(attachment.id)} className={small}>Remover</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {removeError ? <p role="alert" className="text-destructive pt-1 text-xs">{removeError}</p> : null}
      </div>
    </div>
  );
}
