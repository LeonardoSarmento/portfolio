import { Skeleton } from "@portfolio/ui/components/skeleton";
import { toast } from "@portfolio/ui/components/toast";
import { useEffect, useRef, useState } from "react";

import { PathIcon } from "@/components/path-icon";
import { saveErrorMessage } from "@/lib/posts-admin";
import { type VersionFull, type VersionSummary, lineDiff, useCurrentPost, useRestoreVersion, useVersion, useVersions } from "@/lib/versions";
import { cn } from "@/lib/utils";

const head = "text-faint mb-2 block px-2.5 text-[11px] font-semibold tracking-[0.08em] uppercase";
const dot = "mt-1 size-2.5 flex-none rounded-full border-2 border-[#525252] bg-[#111111]";
const version = "flex w-full gap-3 rounded-[10px] border border-transparent px-3 py-2.5 text-left text-foreground hover:bg-selected focus-visible:ring-2 focus-visible:ring-signal outline-none";
const action = "flex h-10 items-center justify-center rounded-[10px] px-4 text-[13px] font-semibold active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-signal outline-none";

const when = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

/**
 * Design 11: the version history of a post in a 480 px side sheet. Every version is a state the
 * post had before a save that changed it; restoring one writes the current state as a version
 * first, then makes the restored text the form's text (through `onRestored`).
 */
export function VersionsSheet({
  open,
  onClose,
  postId,
  title,
  published,
  onRestored,
}: {
  open: boolean;
  onClose: () => void;
  postId: string | null;
  title: string;
  published: boolean;
  onRestored: (version: VersionFull) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) {return;}
    if (open && !el.open) {
      el.showModal();
      el.focus({ preventScroll: true });
    }
    if (!open && el.open) {el.close();}
  }, [open]);

  // Each time the sheet opens it starts from the list, not from the last version looked at.
  useEffect(() => {
    if (!open) {setPicked(null);}
  }, [open]);

  const list = useVersions(open ? postId : null);
  const items: Array<VersionSummary> = list.data?.items ?? [];

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label="Histórico de versões"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) {onClose();}
      }}
      className="outline-none side-sheet bg-[#111111] text-foreground font-ui m-0 ml-auto h-svh max-h-none w-full max-w-[480px] border-l border-l-[#2a2a2a] p-0 backdrop:bg-black/60"
    >
      {open ? (
        <div className="flex h-full flex-col">
          <header className="flex items-start gap-3 border-b border-b-[#222] px-[22px] pt-5 pb-4">
            <div className="flex-1">
              <h2 className="font-display m-0 text-xl font-extrabold">Histórico de versões</h2>
              <p className="text-dim mt-1.5 text-[13px] leading-normal">“{title || "Novo post"}” · salvo automaticamente a cada pausa</p>
            </div>
            <button type="button" aria-label="Fechar" onClick={onClose} className="border-line-2 text-soft flex size-9 flex-none items-center justify-center rounded-[10px] border active:scale-[0.97]">
              <PathIcon d="M6 6l12 12M18 6L6 18" size={16} strokeWidth={2.2} />
            </button>
          </header>

          <div className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-4">
            {!postId ? (
              <p className="text-dim m-0 px-2.5 text-[13px] leading-normal">Salve o rascunho antes: o histórico começa no primeiro salvamento.</p>
            ) : list.isPending ? (
              <div className="flex flex-col gap-2 px-2.5" role="status" aria-label="Carregando o histórico"><Skeleton className="h-12 w-full rounded-[10px]" /><Skeleton className="h-12 w-full rounded-[10px]" /><Skeleton className="h-12 w-full rounded-[10px]" /></div>
            ) : list.isError ? (
              <div className="text-dim flex items-center gap-2 px-2.5 text-[13px]">
                <span>Não foi possível carregar o histórico.</span>
                <button type="button" onClick={() => void list.refetch()} className="border-line-2 text-foreground h-8 rounded-md border px-2.5 text-xs">Tentar de novo</button>
              </div>
            ) : items.length === 0 ? (
              <p className="text-dim m-0 px-2.5 text-[13px] leading-normal">Ainda não há versões. Elas aparecem a cada salvamento que muda o texto.</p>
            ) : (
              <>
                <span className={head}>Versões</span>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={picked === item.id}
                    onClick={() => setPicked(item.id)}
                    className={cn(version, picked === item.id && "border-[#2f5a3d] bg-[#1a1a1a]")}
                  >
                    <span className={dot} />
                    <span className="min-w-0 flex-1">
                      <b className="block font-semibold">{when.format(new Date(item.createdAt))}</b>
                      <span className="text-dim mt-0.5 block truncate text-xs">{item.subject || "Sem assunto"} · {item.bodyLength} caracteres</span>
                    </span>
                  </button>
                ))}
              </>
            )}

            {postId && picked ? <VersionDetail postId={postId} versionId={picked} published={published} onRestored={(v) => { onRestored(v); onClose(); }} /> : null}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

/** One version against the current post: what changes if it is restored, and the restore itself. */
function VersionDetail({
  postId,
  versionId,
  published,
  onRestored,
}: {
  postId: string;
  versionId: string;
  published: boolean;
  onRestored: (version: VersionFull) => void;
}) {
  const version = useVersion(postId, versionId);
  const current = useCurrentPost(postId);
  const restore = useRestoreVersion();
  const [confirming, setConfirming] = useState(false);

  if (version.isPending || current.isPending) {
    return <Skeleton className="mx-2.5 mt-4 h-40 rounded-xl" />;
  }
  if (version.isError || current.isError || !version.data || !current.data) {
    return (
      <div className="text-dim mx-2.5 mt-4 flex items-center gap-2 text-[13px]">
        <span>Não foi possível abrir esta versão.</span>
        <button type="button" onClick={() => { void version.refetch(); void current.refetch(); }} className="border-line-2 text-foreground h-8 rounded-md border px-2.5 text-xs">Tentar de novo</button>
      </div>
    );
  }

  const saved = version.data;
  // Restoring turns the current text into the version's: `−` leaves the text, `+` comes in.
  const diff = lineDiff(current.data.body, saved.body);
  const added = diff?.filter((line) => line.type === "add").length ?? 0;
  const removed = diff?.filter((line) => line.type === "del").length ?? 0;
  const subjectChanges = saved.subject !== current.data.subject;

  const restoreIt = async () => {
    try {
      await restore.mutateAsync({ postId, id: saved.id });
      toast.success("Versão restaurada. O texto atual foi guardado no histórico.");
      onRestored(saved);
    } catch (error) {
      toast.error(saveErrorMessage(error));
    }
  };

  return (
    <section aria-label="Versão escolhida" className="border-line mt-4 rounded-xl border bg-[#0c0c0c] px-4 py-3.5">
      <div className="mb-2.5 flex items-center gap-2">
        <span className="text-dim flex-1 text-xs">Ao restaurar: diferença desta versão para o texto atual</span>
        {diff ? <><span className="text-signal-soft text-xs">+{added}</span><span className="text-destructive ml-2 text-xs">−{removed}</span></> : null}
      </div>
      {subjectChanges ? (
        <p className="text-soft m-0 mb-2.5 text-[13px] leading-normal">Assunto: <del className="text-destructive">{current.data.subject}</del> <ins className="text-signal-softer no-underline">{saved.subject}</ins></p>
      ) : null}
      {diff ? (
        <div className="font-serif max-h-[50vh] overflow-y-auto text-[13px] leading-[1.75] text-soft">
          {diff.map((line, index) => (
            <div
              key={index}
              className={cn(
                "whitespace-pre-wrap break-words",
                line.type === "add" && "text-signal-softer",
                line.type === "del" && "text-destructive line-through",
              )}
            >
              {line.type === "add" ? "+ " : line.type === "del" ? "− " : "  "}
              {line.text || " "}
            </div>
          ))}
        </div>
      ) : (
        <>
          <p className="text-dim m-0 mb-2 text-xs">Texto grande demais para comparar linha a linha. Veja o texto desta versão:</p>
          <pre className="font-serif m-0 max-h-[50vh] overflow-y-auto text-[13px] leading-[1.75] whitespace-pre-wrap break-words text-soft">{saved.body}</pre>
        </>
      )}

      <div className="mt-4 flex flex-col gap-2">
        {confirming ? (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={restore.isPending}
              data-agent-confirm={published ? "Restaura esta versão no post que está no ar: visitantes passam a ler o texto dela" : "Restaura esta versão no rascunho; o texto atual vai para o histórico"}
              onClick={() => void restoreIt()}
              className={cn(action, "bg-cta flex-1 text-white disabled:opacity-50")}
            >
              Confirmar restauração
            </button>
            <button type="button" onClick={() => setConfirming(false)} className={cn(action, "border-line-2 text-foreground border")}>Cancelar</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className={cn(action, "bg-cta w-full text-white")}>Restaurar esta versão</button>
        )}
        <p className="text-dim m-0 text-[11px] leading-snug">
          {published ? "Este post está no ar: restaurar muda o que os visitantes leem. " : ""}
          O texto atual é guardado no histórico antes da restauração.
        </p>
      </div>
    </section>
  );
}
