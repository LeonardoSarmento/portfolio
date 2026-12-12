import { markSeen } from "@/lib/first-visit";

/** The keyboard tips strip above the editor, shown until the author dismisses it. */
export function PostEditorTips() {
  return (
    <div role="note" data-testid="editor-tips" className="border-callout-line bg-callout text-signal-softer flex items-center max-md:hidden gap-3 border-b px-5 py-2 text-xs">
      <span className="min-w-0 flex-1 leading-normal">
        <b className="font-semibold">Dicas.</b>{" "}
        <kbd className="font-ui">Ctrl B</kbd> negrito · <kbd className="font-ui">Ctrl I</kbd> itálico · <kbd className="font-ui">Ctrl E</kbd> código · <kbd className="font-ui">/</kbd> no começo da linha insere blocos · o rascunho salva sozinho 2 s depois que você para de digitar.
      </span>
      <button type="button" onClick={() => markSeen("editor-tips")} className="border-callout-line shrink-0 rounded-md border px-2.5 py-1 hover:bg-white/5">Entendi</button>
    </div>
  );
}
