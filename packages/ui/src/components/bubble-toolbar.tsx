"use client";

import {
  CodeIcon,
  LinkIcon,
  TextBIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
} from "@phosphor-icons/react";
import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { Toggle, ToggleIcon } from "@ui-sdk/react/toggle";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@ui-sdk/react/toolbar";
import * as React from "react";

import { applyEditorLink } from "../lib/editor-link";
import { Button } from "./button";

const item =
  "inline-flex size-7 items-center justify-center rounded-md text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/30 data-[pressed]:bg-primary data-[pressed]:text-primary-foreground disabled:opacity-40 [&_svg]:size-4";

/**
 * The floating bar over a selection (prototype board 03, "barra flutuante"): bold, italic,
 * strikethrough, inline code and link. It shows only while the editor has a non-empty selection and
 * the editor has focus; Tiptap's BubbleMenu hides it on blur and on scroll/resize. It is mounted only
 * in the visual mode, so the Markdown and Prévia modes never show it. The phone keeps PhoneToolbar.
 */
export function BubbleToolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      strike: current.isActive("strike"),
      code: current.isActive("code"),
      link: (current.getAttributes("link").href as string | undefined) ?? "",
    }),
  });
  const [linking, setLinking] = React.useState(false);
  const [href, setHref] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  // Pressing a button must not take the focus (and the selection) away from the text.
  const keep = (event: React.MouseEvent) => event.preventDefault();

  React.useEffect(() => {
    if (linking) {
      inputRef.current?.focus();
    }
  }, [linking]);

  // Moving the selection with the focus outside the link field ends the link step, so the next
  // selection starts with the bar's buttons rather than an old address.
  React.useEffect(() => {
    const onSelection = () => {
      if (!inputRef.current?.contains(document.activeElement)) {
        setLinking(false);
        setError(null);
      }
    };
    editor.on("selectionUpdate", onSelection);
    return () => {
      editor.off("selectionUpdate", onSelection);
    };
  }, [editor]);

  const openLink = () => {
    setHref(state.link);
    setError(null);
    setLinking(true);
  };

  const closeLink = () => {
    setLinking(false);
    setError(null);
    editor.commands.focus();
  };

  const apply = () => {
    const message = applyEditorLink(editor, href.trim());
    setError(message);
    if (!message) {
      setLinking(false);
    }
  };

  return (
    <BubbleMenu
      editor={editor}
      // The plugin waits 250 ms before it moves the bar; the selection should carry it at once.
      updateDelay={0}
      className="z-[4] flex items-center rounded-lg border border-line bg-[rgba(10,10,10,0.78)] p-1 shadow-lg backdrop-blur-[14px] backdrop-saturate-[1.6] max-md:hidden motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-150"
    >
      {linking ? (
        <div className="flex flex-col gap-1 px-1 py-0.5">
          <div
            className="flex items-center gap-1.5"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                apply();
              } else if (event.key === "Escape") {
                event.preventDefault();
                closeLink();
              }
            }}
          >
            <input
              ref={inputRef}
              aria-label="Endereço do link"
              aria-invalid={error ? true : undefined}
              value={href}
              placeholder="https://"
              inputMode="url"
              autoCapitalize="none"
              onChange={(event) => {
                setHref(event.target.value);
                setError(null);
              }}
              className="h-7 w-56 rounded-md border border-line bg-input/20 px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <Button type="button" size="sm" onMouseDown={keep} onClick={apply}>
              Aplicar link
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onMouseDown={keep}
              onClick={closeLink}
            >
              Cancelar
            </Button>
          </div>
          {error ? (
            <p role="alert" className="px-0.5 text-xs text-red-500">
              {error}
            </p>
          ) : null}
        </div>
      ) : (
        <Toolbar aria-label="Formatação da seleção" className="flex items-center gap-0.5">
          <Toggle
            aria-label="Negrito"
            aria-keyshortcuts="Control+B"
            pressed={state.bold}
            className={item}
            onMouseDown={keep}
            onPressedChange={() => editor.chain().focus().toggleBold().run()}
          >
            <ToggleIcon>
              <TextBIcon />
            </ToggleIcon>
          </Toggle>
          <Toggle
            aria-label="Itálico"
            aria-keyshortcuts="Control+I"
            pressed={state.italic}
            className={item}
            onMouseDown={keep}
            onPressedChange={() => editor.chain().focus().toggleItalic().run()}
          >
            <ToggleIcon>
              <TextItalicIcon />
            </ToggleIcon>
          </Toggle>
          <Toggle
            aria-label="Tachado"
            pressed={state.strike}
            className={item}
            onMouseDown={keep}
            onPressedChange={() => editor.chain().focus().toggleStrike().run()}
          >
            <ToggleIcon>
              <TextStrikethroughIcon />
            </ToggleIcon>
          </Toggle>
          <Toggle
            aria-label="Código em linha"
            aria-keyshortcuts="Control+E"
            pressed={state.code}
            className={item}
            onMouseDown={keep}
            onPressedChange={() => editor.chain().focus().toggleCode().run()}
          >
            <ToggleIcon>
              <CodeIcon />
            </ToggleIcon>
          </Toggle>
          <ToolbarSeparator className="mx-1 h-5 w-px bg-border" />
          <ToolbarButton
            aria-label="Link"
            aria-pressed={state.link !== ""}
            className={item}
            onMouseDown={keep}
            onClick={openLink}
          >
            <LinkIcon aria-hidden="true" />
          </ToolbarButton>
        </Toolbar>
      )}
    </BubbleMenu>
  );
}
