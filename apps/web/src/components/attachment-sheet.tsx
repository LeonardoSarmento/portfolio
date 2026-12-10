import { toast } from "@portfolio/ui/components/toast";
import { useEffect, useRef } from "react";

import { PathIcon } from "@/components/path-icon";
import { mockAttachments } from "@/lib/mock";

// The simulated body of the code attachment (design 09).
const CODE = [
  "export function greet(name: string) {",
  "  const hour = new Date().getHours()",
  "  const part = hour < 12 ? 'bom dia' : 'boa tarde'",
  "  return `${part}, ${name}!`",
  "}",
  "",
  "// uso",
  "greet('leitor')",
];

const sheetButton = "border-line-2 text-soft flex size-9 items-center justify-center rounded-[10px] border active:scale-[0.97]";
const head = "text-faint mb-2 block text-[11px] font-semibold tracking-[0.08em] uppercase";

/** Design 09: an attachment of the post in a 560 px side sheet. The open name lives in the URL (?anexo). */
export function AttachmentSheet({ slug, name, onClose, onSelect }: { slug: string; name?: string; onClose: () => void; onSelect: (name: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const attachments = mockAttachments(slug);
  const index = attachments.findIndex((a) => a.name === name);
  const current = index >= 0 ? attachments[index] : undefined;
  const open = Boolean(current);

  useEffect(() => {
    const el = dialog.current;
    if (!el) {return;}
    if (open && !el.open) {
      el.showModal();
      el.focus({ preventScroll: true });
    }
    if (!open && el.open) {el.close();}
  }, [open]);

  const step = (delta: number) => {
    const next = attachments[(index + delta + attachments.length) % attachments.length];
    if (next) {onSelect(next.name);}
  };
  const code = CODE.join("\n");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Código copiado");
    } catch {
      toast.error("Não foi possível copiar");
    }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = current?.name ?? "anexo.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label={current ? `Anexo: ${current.name}` : "Anexo"}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) {onClose();}
      }}
      className="outline-none side-sheet bg-[#111111] text-foreground border-l-[#2a2a2a] font-ui m-0 ml-auto h-svh max-h-none w-full max-w-[560px] border-l p-0 backdrop:bg-black/60"
    >
      {current ? (
        <div className="flex h-full flex-col">
          <header className="border-line flex items-center gap-3 border-b px-[22px] py-[18px]">
            <span className="border-callout-line bg-[#0f2417] text-signal-soft flex size-10 flex-none items-center justify-center rounded-[10px] border">
              <PathIcon d={current.kind === "code" ? "M9 8l-4 4 4 4M15 8l4 4-4 4" : "M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4"} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display m-0 truncate text-lg font-extrabold">{current.name}</h2>
              <div className="text-dim mt-0.5 text-xs">Anexo {index + 1} de {attachments.length} · {current.kind === "code" ? "TypeScript" : "Imagem"} · {current.size}</div>
            </div>
            <button type="button" aria-label="Anexo anterior" onClick={() => step(-1)} className={sheetButton}><PathIcon d="M15 5l-7 7 7 7" size={16} strokeWidth={2} /></button>
            <button type="button" aria-label="Próximo anexo" onClick={() => step(1)} className={sheetButton}><PathIcon d="M9 5l7 7-7 7" size={16} strokeWidth={2} /></button>
            <button type="button" aria-label="Fechar" onClick={onClose} className={sheetButton}><PathIcon d="M6 6l12 12M18 6L6 18" size={16} strokeWidth={2.2} /></button>
          </header>

          <div className="flex flex-1 flex-col gap-[18px] overflow-y-auto px-[22px] py-5">
            {current.kind === "code" ? (
              <div className="border-line overflow-hidden rounded-xl border bg-[#0c0c0c]">
                <div className="text-dim flex items-center gap-2 border-b border-b-[#222] px-3 py-2 text-xs">
                  <span className="flex-1">src/{current.name}</span>
                  <span>{CODE.length} linhas</span>
                </div>
                <pre className="m-0 overflow-x-auto px-3 py-3.5 font-mono text-[12.5px] leading-[1.75] whitespace-pre text-soft">
                  {CODE.map((line, i) => (
                    <div key={i}>
                      <span className="text-faint mr-3.5 inline-block w-[26px] text-right select-none">{i + 1}</span>
                      {line}
                    </div>
                  ))}
                </pre>
              </div>
            ) : (
              <div className="border-line text-faint flex h-48 items-center justify-center rounded-xl border bg-[#171717] text-sm">[pré-visualização da imagem]</div>
            )}

            <div>
              <span className={head}>Citado no post</span>
              <a href="#" onClick={(e) => { e.preventDefault(); onClose(); }} className="border-line text-soft block rounded-[10px] border px-3 py-2.5 text-[13px] leading-normal">
                Seção <b className="text-foreground">A stack</b> · “…um exemplo pequeno de função tipada…”
              </a>
            </div>

            {attachments.length > 1 ? (
              <div>
                <span className={head}>Outros anexos</span>
                {attachments.filter((a) => a.name !== current.name).map((a) => (
                  <button key={a.name} type="button" onClick={() => onSelect(a.name)} className="border-line text-foreground flex w-full items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-left text-[13px]">
                    <span className="h-7 w-10 flex-none rounded-md bg-[#1f1f1f]" />
                    <span className="flex-1">{a.name}</span>
                    <span className="text-dim text-xs">{a.size}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <footer className="border-line flex gap-2.5 border-t border-t-[#222] bg-side px-[22px] pt-3.5 pb-[18px]">
            <button type="button" onClick={copy} className="bg-cta flex h-10 flex-1 items-center justify-center rounded-[10px] text-[13px] font-semibold text-white active:scale-[0.97]">Copiar código</button>
            <button type="button" onClick={download} className="border-line-2 text-foreground flex h-10 flex-1 items-center justify-center rounded-[10px] border text-[13px] active:scale-[0.97]">Baixar arquivo</button>
          </footer>
        </div>
      ) : null}
    </dialog>
  );
}
