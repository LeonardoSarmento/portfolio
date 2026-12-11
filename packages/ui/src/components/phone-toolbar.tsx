"use client";

import { CodeIcon, LinkIcon, ListBulletsIcon, PlusIcon } from "@phosphor-icons/react";
import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import * as React from "react";

const safeLink = /^(https?:\/\/|mailto:|\/|#)/i;
const key = "text-[#d4d4d4] flex h-12 flex-1 items-center justify-center rounded-[10px] border-0 bg-transparent active:scale-[0.95] disabled:opacity-40 aria-pressed:bg-[#1c1c1c] aria-pressed:text-[#86efac] [&_svg]:size-5";

/**
 * The phone's formatting bar (prototype board 29): one row at the foot of the screen, 48 px targets:
 * bold, italic, heading, list, link, code and "+", which opens the "/" block menu on an empty line.
 * The desktop has its own, wider toolbar; this one is hidden from 48 rem up.
 */
export function PhoneToolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      heading: current.isActive("heading", { level: 2 }),
      bullet: current.isActive("bulletList"),
      code: current.isActive("code"),
      link: (current.getAttributes("link").href as string | undefined) ?? "",
    }),
  });
  const [linking, setLinking] = React.useState(false);
  const [href, setHref] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const run = () => editor.chain().focus();
  // Pressing a button must not take the focus (and the keyboard) away from the text.
  const keep = (event: React.PointerEvent | React.MouseEvent) => event.preventDefault();

  const apply = () => {
    const address = href.trim();
    if (!safeLink.test(address)) {
      setError("Use um endereço com https://, mailto:, / ou #.");
      return;
    }
    if (editor.state.selection.empty && !editor.isActive("link")) {
      setError("Selecione o texto que vira o link.");
      return;
    }
    run().extendMarkRange("link").setLink({ href: address }).run();
    setLinking(false);
  };

  const plus = () => {
    const { $from } = editor.state.selection;
    const chain = run();
    // The menu opens only on a "/" alone at the start of a line: on a line with text, start a new one first.
    if ($from.parent.content.size > 0) {chain.setTextSelection($from.end()).splitBlock().unsetAllMarks();}
    chain.insertContent("/").run();
  };

  return (
    <div
      role="toolbar"
      aria-label="Formatação"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-[#0f0f0f] px-2 pt-1 pb-[calc(10px+env(safe-area-inset-bottom,0px))] md:hidden"
    >
      {linking ? (
        <div className="flex flex-col gap-1.5 px-1 py-1.5">
          <div className="flex items-center gap-2">
            <input
              aria-label="Endereço do link"
              value={href}
              onChange={(event) => { setHref(event.target.value); setError(null); }}
              placeholder="https://"
              inputMode="url"
              autoCapitalize="none"
              className="h-12 min-w-0 flex-1 rounded-[10px] border border-[#333] bg-[#111] px-3 text-base text-foreground outline-none focus:border-signal"
            />
            <button type="button" onPointerDown={keep} onClick={apply} className="h-12 rounded-[10px] bg-cta px-4 text-sm font-semibold text-white">Aplicar</button>
            <button type="button" onPointerDown={keep} onClick={() => setLinking(false)} className="h-12 px-2 text-sm text-dim">Cancelar</button>
          </div>
          {error ? <p role="alert" className="m-0 px-1 text-xs text-[#f87171]">{error}</p> : null}
        </div>
      ) : (
        <div className="flex gap-0.5">
          <button type="button" aria-label="Negrito" aria-pressed={state.bold} onPointerDown={keep} onClick={() => run().toggleBold().run()} className={key}><b className="text-[17px]">B</b></button>
          <button type="button" aria-label="Itálico" aria-pressed={state.italic} onPointerDown={keep} onClick={() => run().toggleItalic().run()} className={key}><i className="font-serif text-[17px]">I</i></button>
          <button type="button" aria-label="Título" aria-pressed={state.heading} onPointerDown={keep} onClick={() => run().toggleHeading({ level: 2 }).run()} className={key}><span className="text-[15px] font-bold">H</span></button>
          <button type="button" aria-label="Lista" aria-pressed={state.bullet} onPointerDown={keep} onClick={() => run().toggleBulletList().run()} className={key}><ListBulletsIcon aria-hidden="true" /></button>
          <button type="button" aria-label="Link" aria-pressed={state.link !== ""} onPointerDown={keep} onClick={() => { setHref(state.link); setError(null); setLinking(true); }} className={key}><LinkIcon aria-hidden="true" /></button>
          <button type="button" aria-label="Código em linha" aria-pressed={state.code} onPointerDown={keep} onClick={() => run().toggleCode().run()} className={key}><CodeIcon aria-hidden="true" /></button>
          <button type="button" aria-label="Inserir bloco" onPointerDown={keep} onClick={plus} className={key}><PlusIcon aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
