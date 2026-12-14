"use client";

import {
  CodeBlockIcon,
  ListBulletsIcon,
  ListNumbersIcon,
  MinusIcon,
  ParagraphIcon,
  QuotesIcon,
  TableIcon,
  TextHThreeIcon,
  TextHTwoIcon,
} from "@phosphor-icons/react";
import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import * as React from "react";
import { createPortal } from "react-dom";

import { filterBlocks, slashQuery } from "../lib/slash-blocks";
import type { SlashBlock } from "../lib/slash-blocks";

const ICONS: Record<SlashBlock["id"], React.ComponentType<{ "aria-hidden"?: boolean }>> = {
  paragraph: ParagraphIcon,
  heading2: TextHTwoIcon,
  heading3: TextHThreeIcon,
  bullet: ListBulletsIcon,
  ordered: ListNumbersIcon,
  quote: QuotesIcon,
  code: CodeBlockIcon,
  table: TableIcon,
  divider: MinusIcon,
};

function insert(editor: Editor, block: SlashBlock["id"], range: { from: number; to: number }) {
  const chain = editor.chain().focus().deleteRange(range);
  switch (block) {
    case "paragraph": chain.setParagraph().run(); break;
    case "heading2": chain.setHeading({ level: 2 }).run(); break;
    case "heading3": chain.setHeading({ level: 3 }).run(); break;
    case "bullet": chain.toggleBulletList().run(); break;
    case "ordered": chain.toggleOrderedList().run(); break;
    case "quote": chain.setBlockquote().run(); break;
    case "code": chain.setCodeBlock().run(); break;
    case "table": chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); break;
    case "divider": chain.setHorizontalRule().run(); break;
  }
}

/** The label with the typed letters marked, like the design: "<b>Ta</b>bela". */
function Marked({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().normalize("NFD").replaceAll(/[̀-ͯ]/g, "").indexOf(query.toLowerCase().normalize("NFD").replaceAll(/[̀-ͯ]/g, "")) : -1;
  if (at < 0) {return <>{text}</>;}
  return (
    <>
      {text.slice(0, at)}
      <b className="font-semibold text-signal-soft">{text.slice(at, at + query.length)}</b>
      {text.slice(at + query.length)}
    </>
  );
}

// The "/" menu of the visual editor (prototype board 03): on an empty start of line, "/" opens a list
// of blocks, typing narrows it, the arrows move, Enter inserts, Esc closes. It is part of the editor,
// which only the signed-in author ever loads (the writing screens are behind the login).
export function SlashMenu({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const { selection } = current.state;
      if (!selection.empty || !current.isEditable) {return null;}
      const { $from } = selection;
      if ($from.parent.type.name !== "paragraph") {return null;}
      const query = slashQuery($from.parent.textBetween(0, $from.parentOffset, undefined, "￼"));
      if (query === null) {return null;}
      const from = $from.pos - query.length - 1;
      return { query, from, to: $from.pos };
    },
  });
  const [active, setActive] = React.useState(0);
  // Esc closes the menu for this "/" only: typing on, or a new "/", opens it again.
  const [dismissed, setDismissed] = React.useState<{ from: number; query: string } | null>(null);
  const items = state ? filterBlocks(state.query) : [];
  const open = Boolean(state) && items.length > 0 && !(dismissed && dismissed.from === state!.from && dismissed.query === state!.query);

  React.useEffect(() => setActive(0), [state?.query, state?.from]);

  // Arrow keys, Enter, Tab and Esc go to the menu before the editor sees them.
  const latest = React.useRef({ open, items, active, state });
  latest.current = { open, items, active, state };
  React.useEffect(() => {
    const host = editor.view.dom.parentElement;
    if (!host) {return;}
    const onKey = (event: KeyboardEvent) => {
      const { open: isOpen, items: list, active: at, state: now } = latest.current;
      if (!isOpen || !now || event.isComposing) {return;}
      const take = () => {
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      if (event.key === "ArrowDown") {take(); setActive((at + 1) % list.length);}
      else if (event.key === "ArrowUp") {take(); setActive((at - 1 + list.length) % list.length);}
      else if (event.key === "Enter" || event.key === "Tab") {take(); insert(editor, list[at]!.id, now);}
      else if (event.key === "Escape") {take(); setDismissed({ from: now.from, query: now.query });}
    };
    host.addEventListener("keydown", onKey, true);
    return () => host.removeEventListener("keydown", onKey, true);
  }, [editor]);

  if (!open || !state || typeof document === "undefined") {return null;}
  const caret = editor.view.coordsAtPos(state.to);
  const width = 300;
  const left = Math.max(8, Math.min(caret.left, window.innerWidth - width - 8));
  // Below the line, or above it when there is no room.
  const below = window.innerHeight - caret.bottom > 340;

  return createPortal(
    <div
      role="listbox"
      aria-label="Blocos"
      data-testid="slash-menu"
      // Keep the caret in the text: clicking an item must not blur the editor first.
      onMouseDown={(event) => event.preventDefault()}
      style={{ position: "fixed", left, width, ...(below ? { top: caret.bottom + 6 } : { bottom: window.innerHeight - caret.top + 6 }) }}
      className="z-50 max-h-[336px] overflow-y-auto rounded-xl border border-[#404040] bg-[#1a1a1a] p-1.5 font-ui text-sm text-foreground shadow-[0_16px_40px_rgba(0,0,0,0.6)]"
    >
      <div className="px-2.5 pt-1.5 pb-1 text-[11px] tracking-[0.06em] text-faint uppercase">Blocos{state.query ? ` · “${state.query}”` : ""}</div>
      {items.map((item, i) => {
        const Icon = ICONS[item.id];
        const on = i === active;
        return (
          <div
            key={item.id}
            id={`slash-${item.id}`}
            role="option"
            aria-selected={on}
            onMouseMove={() => setActive(i)}
            onClick={() => insert(editor, item.id, state)}
            className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-[7px] ${on ? "bg-[#262626]" : ""}`}
          >
            <span className="flex size-[18px] flex-none items-center justify-center text-[#d4d4d4] [&_svg]:size-[18px]"><Icon aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <Marked text={item.label} query={state.query} />
              {item.hint ? <>{" "}<span className="ml-1.5 text-xs text-faint">· {item.hint}</span></> : null}
            </span>
            {on ? <kbd className="rounded-[5px] border border-b-2 border-[#404040] bg-[#1f1f1f] px-1.5 text-[11px] font-semibold text-[#d4d4d4]">↵</kbd> : null}
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
