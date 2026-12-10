import { toast } from "@portfolio/ui/components/toast";
import { useEffect, useRef } from "react";

import { PathIcon } from "@/components/path-icon";

const head = "text-faint mb-2 block px-2.5 text-[11px] font-semibold tracking-[0.08em] uppercase";
const dot = "mt-1 size-2.5 flex-none rounded-full border-2 border-[#525252] bg-[#111111]";
const version = "flex w-full gap-3 rounded-[10px] border border-transparent px-3 py-2.5 text-left text-foreground";

/**
 * Design 11: the version history of a post in a 480 px side sheet. The versions are simulated: the
 * server keeps one copy of a post today, so there is nothing to restore yet.
 */
export function VersionsSheet({ open, onClose, title }: { open: boolean; onClose: () => void; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el) {return;}
    if (open && !el.open) {
      el.showModal();
      el.focus({ preventScroll: true });
    }
    if (!open && el.open) {el.close();}
  }, [open]);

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
          <span className={head}>Hoje</span>
          <button type="button" className={version}>
            <span className={`${dot} border-signal bg-signal`} />
            <span className="flex-1">
              <span className="flex items-center gap-2"><b className="font-semibold">Versão atual</b><span className="bg-callout-line text-signal-softer rounded-full px-2 text-[11px] leading-[18px]">rascunho</span></span>
              <span className="text-dim mt-0.5 block text-xs">23:24 · +2 parágrafos</span>
            </span>
          </button>
          <button type="button" aria-current="true" className={`${version} border-[#2f5a3d] bg-[#1a1a1a]`}>
            <span className={dot} />
            <span className="flex-1"><b className="block font-semibold">22:58</b><span className="text-dim mt-0.5 block text-xs">Título alterado · seção “Por que Markdown por baixo”</span></span>
          </button>
          <button type="button" className={version}>
            <span className={dot} />
            <span className="flex-1"><b className="block font-semibold">21:40</b><span className="text-dim mt-0.5 block text-xs">Labels: + stack</span></span>
          </button>
          <span className={`${head} mt-3`}>Ontem</span>
          <button type="button" className={version}>
            <span className={dot} />
            <span className="flex-1"><b className="block font-semibold">5 dez · 18:12</b><span className="text-dim mt-0.5 block text-xs">Primeiro rascunho</span></span>
          </button>

          <div className="border-line mx-2.5 mt-4 rounded-xl border bg-[#0c0c0c] px-4 py-3.5">
            <div className="mb-2.5 flex items-center"><span className="text-dim flex-1 text-xs">Diferença 22:58 → atual</span><span className="text-signal-soft text-xs">+48</span><span className="ml-2 text-xs text-[#fca5a5]">−12</span></div>
            <div className="font-serif text-[13px] leading-[1.75] text-soft">
              <p className="m-0 mb-2.5">O editor agora aceita texto rico, <del>mas salva HTML</del> <ins className="text-signal-softer no-underline">mas guarda tudo em Markdown</ins>.</p>
              <p className="m-0"><ins className="text-signal-softer no-underline">Assim o mesmo arquivo serve para o site, o feed e a exportação.</ins></p>
            </div>
          </div>
        </div>

        <footer className="flex gap-2.5 border-t border-t-[#222] bg-side px-[22px] pt-3.5 pb-[18px]">
          <button type="button" onClick={() => { toast.success("Versão restaurada (simulado)"); onClose(); }} className="bg-cta flex h-10 flex-1 items-center justify-center rounded-[10px] text-[13px] font-semibold text-white active:scale-[0.97]">Restaurar versão das 22:58</button>
          <button type="button" onClick={() => toast.success("Cópia criada (simulado)")} className="border-line-2 text-foreground flex h-10 items-center rounded-[10px] border px-4 text-[13px] active:scale-[0.97]">Fazer cópia</button>
        </footer>
      </div>
    </dialog>
  );
}
