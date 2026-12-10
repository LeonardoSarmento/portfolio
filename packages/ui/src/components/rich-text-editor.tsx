"use client";

import {
  ArrowUUpLeftIcon,
  ArrowUUpRightIcon,
  CaretUpDownIcon,
  CodeIcon,
  LinkIcon,
  ListBulletsIcon,
  ListNumbersIcon,
  TableIcon,
  TextBIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
} from "@phosphor-icons/react";
import type { Editor } from "@tiptap/core";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@ui-sdk/react/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ui-sdk/react/select";
import { Textarea } from "@ui-sdk/react/textarea";
import { Toggle, ToggleGroup, ToggleIcon } from "@ui-sdk/react/toggle";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@ui-sdk/react/toolbar";
import { cn } from "cn";
import * as React from "react";

import { editorExtensions, survivesTheEditor } from "../lib/markdown-fidelity";
import { restoreEntities } from "../lib/markdown-source";
import { Button } from "./button";
import { Input } from "./input";

type Mode = "visual" | "markdown" | "preview";

export type RichTextChange = {
  // Who changed the text: a person typing or using the toolbar, or an agent through the bridge.
  source: "user" | "agent";
  reason: string;
  // Only where ui-sdk can take the change back (the Markdown field): call it to keep the old text.
  cancel?: () => void;
};

export type RichTextEditorProps = {
  /** The text, as Markdown: the one format the site stores and renders. */
  value: string;
  onValueChange: (value: string, details: RichTextChange) => void;
  /** Names the writing area for people and for agents. */
  label?: string;
  /** Id of the writing area, so a form can focus it or point an error at it. */
  id?: string;
  invalid?: boolean;
  describedBy?: string;
  /** Renders the Markdown beside the source in the Markdown mode. */
  renderPreview?: (markdown: string) => React.ReactNode;
  /**
   * The design's chrome (prototype 03): a translucent toolbar, a borderless writing column, the
   * Markdown as one wide source and a Prévia mode. The parent owns the mode and its switch.
   */
  design?: boolean;
  mode?: Mode;
  onModeChange?: (mode: Mode) => void;
  hideModeSwitch?: boolean;
  /** Shown between the toolbar and the writing area in the visual mode (the title, in the design). */
  beforeContent?: React.ReactNode;
};

const blocks = [
  { value: "paragraph", label: "Parágrafo" },
  { value: "heading2", label: "Título" },
  { value: "heading3", label: "Subtítulo" },
  { value: "blockquote", label: "Citação" },
  { value: "codeBlock", label: "Bloco de código" },
] as const;

// Putting a text into the editor is not something to undo: out of the history, and not an edit.
function loadText(editor: Editor, markdown: string) {
  editor
    .chain()
    .setMeta("addToHistory", false)
    .setContent(markdown, { contentType: "markdown", emitUpdate: false })
    .run();
}

const itemClass =
  "inline-flex size-7 items-center justify-center rounded-md text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/30 data-[pressed]:bg-primary data-[pressed]:text-primary-foreground disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:size-4";

/** Only addresses a reader can safely follow: web, mail, or inside the site. */
const safeLink = /^(https?:\/\/|mailto:|\/|#)/i;

// A visual editor over Markdown, built from ui-sdk parts: the toolbar, its toggles, the block
// selector and the link popover are ui-sdk components (named, keyboard-ready and visible to
// agents). The writing surface is Tiptap; a second mode edits the Markdown itself with ui-sdk's
// Textarea, which is also how an agent writes the text.
//
// The visual mode only opens a text it can give back unchanged (`survivesTheEditor`); anything
// else stays in the Markdown mode, so opening a post never rewrites it.

export function RichTextEditor({
  value,
  onValueChange,
  label = "Texto do post",
  id,
  invalid,
  describedBy,
  renderPreview,
  design = false,
  mode: controlledMode,
  onModeChange,
  hideModeSwitch = false,
  beforeContent,
}: RichTextEditorProps) {
  // The rule parses the whole text: measure it once, not once per piece of state.
  const [opensVisually] = React.useState(() => survivesTheEditor(value));
  const [innerMode, setInnerMode] = React.useState<Mode>(opensVisually ? "visual" : "markdown");
  const mode = controlledMode ?? innerMode;
  const setMode = (next: Mode) => {
    if (controlledMode === undefined) {setInnerMode(next);}
    onModeChange?.(next);
  };
  const [notice, setNotice] = React.useState<string | null>(
    opensVisually ? null : "Este texto tem partes que o modo visual não preserva. Edite em Markdown.",
  );
  const lastEmitted = React.useRef(value);

  const emit = React.useCallback(
    (next: string, details: RichTextChange) => {
      lastEmitted.current = next;
      onValueChange(next, details);
    },
    [onValueChange],
  );

  const attributes: Record<string, string> = {
    "aria-label": label,
    "aria-multiline": "true",
    class: design
      ? "typeset typeset-docs inbox-prose min-h-72 max-w-none outline-none"
      : "typeset typeset-docs min-h-72 max-w-none rounded-md border bg-input/20 p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
  };
  if (id) {
    attributes.id = id;
  }
  if (invalid) {
    attributes["aria-invalid"] = "true";
  }
  if (describedBy) {
    attributes["aria-describedby"] = describedBy;
  }

  const editor = useEditor({
    extensions: [...editorExtensions, Markdown],
    content: value,
    contentType: "markdown",
    immediatelyRender: false,
    editorProps: { attributes },
    // Only real edits reach this: loading a text into the editor does not call it.
    onUpdate: ({ editor: current }) =>
      emit(restoreEntities(current.getMarkdown()), { source: "user", reason: "visual-edit" }),
  });

  // Tiptap reads its attributes when it is created: keep them in step with the props after that.
  const attributesKey = JSON.stringify(attributes);
  React.useEffect(() => {
    editor?.setOptions({ editorProps: { attributes: JSON.parse(attributesKey) as Record<string, string> } });
  }, [editor, attributesKey]);

  // A text changed from outside (another post opened, a Markdown edit) replaces the document.
  React.useEffect(() => {
    if (editor && value !== lastEmitted.current) {
      lastEmitted.current = value;
      loadText(editor, value);
    }
  }, [editor, value]);

  // A controlled parent moves the mode by props, not through `switchMode`, so the same rules run
  // here: entering the visual mode reloads the text (a Markdown edit must not be lost) and a text
  // the visual mode cannot keep sends the parent back to Markdown.
  const lastControlled = React.useRef<Mode | undefined>(undefined);
  const reverted = React.useRef(false);
  React.useEffect(() => {
    if (controlledMode === undefined) {return;}
    const before = lastControlled.current;
    lastControlled.current = controlledMode;
    if (controlledMode !== "visual") {
      // The move to Markdown that this effect itself asked for keeps its explanation on screen.
      if (reverted.current) {
        reverted.current = false;
        return;
      }
      if (before !== undefined) {setNotice(null);}
      return;
    }
    if (!survivesTheEditor(value)) {
      setNotice(
        before === undefined
          ? "Este texto tem partes que o modo visual não preserva. Edite em Markdown."
          : "Este texto tem partes que o modo visual não preserva. Continue em Markdown.",
      );
      lastControlled.current = "markdown";
      reverted.current = true;
      onModeChange?.("markdown");
      return;
    }
    setNotice(null);
    if (before !== undefined && editor) {loadText(editor, value);}
    // `value` and `editor` are read at the moment the mode changes, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlledMode]);

  const switchMode = (next: Mode) => {
    if (next === mode) {
      return;
    }
    if (next === "visual") {
      if (!survivesTheEditor(value)) {
        setNotice("Este texto tem partes que o modo visual não preserva. Continue em Markdown.");
        return;
      }
      if (editor) {
        loadText(editor, value);
      }
    }
    setNotice(null);
    setMode(next);
  };

  return (
    <div className={design ? undefined : "space-y-2"}>
      {hideModeSwitch ? null : (
      <ToggleGroup
        aria-label="Modo de edição"
        deselectable={false}
        value={[mode]}
        onValueChange={([next]) => next && switchMode(next as Mode)}
        className="inline-flex gap-1"
      >
        <Toggle value="visual" aria-label="Visual" className={cn(itemClass, "w-auto px-3 text-xs")}>
          Visual
        </Toggle>
        <Toggle value="markdown" aria-label="Markdown" className={cn(itemClass, "w-auto px-3 text-xs")}>
          Markdown
        </Toggle>
      </ToggleGroup>
      )}

      {notice ? (
        <p role="status" className={cn("text-sm text-amber-500", design && "px-5 pt-3 md:px-10")}>
          {notice}
        </p>
      ) : null}

      {mode === "visual" ? (
        <>
          {editor ? <FormattingToolbar editor={editor} design={design} /> : null}
          {beforeContent}
          {design ? (
            <div className="mx-auto w-full max-w-[660px] px-5 pt-5 pb-16 md:px-0">
              <EditorContent editor={editor} />
            </div>
          ) : (
            <EditorContent editor={editor} />
          )}
        </>
      ) : mode === "preview" ? (
        <div className="flex justify-center px-5 py-7 md:px-10">
          <div className="border-line w-full max-w-[680px] overflow-hidden rounded-[14px] border" data-testid="preview">
            <div className="border-line bg-field-2 text-dim border-b px-[18px] py-3 text-xs">Como o leitor vai ver · caixa de entrada</div>
            <div className="px-[30px] py-[26px]">
              {value.trim() ? renderPreview?.(value) : <p className="text-sm text-dim">A prévia aparece aqui enquanto você escreve.</p>}
            </div>
          </div>
        </div>
      ) : design ? (
        <div className="px-5 py-7 md:px-10">
          <Textarea
            id={id}
            aria-label="Texto em Markdown"
            aria-invalid={invalid ? true : undefined}
            aria-describedby={describedBy}
            rows={24}
            className="border-line max-w-[760px] min-h-72 w-full rounded-xl border bg-[#0b0f19] px-[22px] py-5 font-ui text-[13px] leading-[1.8] text-soft outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            value={value}
            onValueChange={(next, details) =>
              emit(next, {
                source: details.source === "agent" ? "agent" : "user",
                reason: "markdown-edit",
                cancel: details.cancel,
              })
            }
          />
        </div>
      ) : (
        <div className={cn("grid gap-4", renderPreview && "md:grid-cols-2")}>
          <Textarea
            id={id}
            aria-label="Texto em Markdown"
            aria-invalid={invalid ? true : undefined}
            aria-describedby={describedBy}
            rows={22}
            className="min-h-72 w-full rounded-md border bg-input/20 p-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            value={value}
            onValueChange={(next, details) =>
              emit(next, {
                source: details.source === "agent" ? "agent" : "user",
                reason: "markdown-edit",
                cancel: details.cancel,
              })
            }
          />
          {renderPreview ? (
            <section aria-label="Prévia" className="min-w-0 space-y-2">
              <p className="text-sm font-medium">Prévia</p>
              <div className="min-h-40 rounded-md border p-4" data-testid="preview">
                {value.trim() ? (
                  renderPreview(value)
                ) : (
                  <p className="text-sm text-muted-foreground">A prévia aparece aqui enquanto você escreve.</p>
                )}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}

function FormattingToolbar({ editor, design = false }: { editor: Editor; design?: boolean }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      strike: current.isActive("strike"),
      code: current.isActive("code"),
      bullet: current.isActive("bulletList"),
      ordered: current.isActive("orderedList"),
      inTable: current.isActive("table"),
      link: (current.getAttributes("link").href as string | undefined) ?? "",
      block: blockOf(current),
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
    }),
  });
  const [href, setHref] = React.useState("");
  const [linkError, setLinkError] = React.useState<string | null>(null);
  // Controlled, so a refused address keeps the popover (and its message) open.
  const [linkOpen, setLinkOpen] = React.useState(false);

  const run = () => editor.chain().focus();

  const setBlock = (value: string | null) => {
    if (!value) {return;}
    const chain = run();
    if (value === "paragraph") {chain.setParagraph().run();}
    else if (value === "heading2") {chain.setHeading({ level: 2 }).run();}
    else if (value === "heading3") {chain.setHeading({ level: 3 }).run();}
    else if (value === "blockquote") {chain.setBlockquote().run();}
    else if (value === "codeBlock") {chain.setCodeBlock().run();}
  };

  const applyLink = () => {
    const address = href.trim();
    if (!safeLink.test(address)) {
      setLinkError("Use um endereço que comece com https://, mailto:, / ou #.");
      return false;
    }
    // A link needs the text it wraps: with nothing selected and no link under the cursor,
    // setLink would do nothing and say nothing.
    if (editor.state.selection.empty && !editor.isActive("link")) {
      setLinkError("Selecione o texto que vira o link.");
      return false;
    }
    setLinkError(null);
    run().extendMarkRange("link").setLink({ href: address }).run();
    setLinkOpen(false);
    return true;
  };

  return (
    <Toolbar
      aria-label="Formatação do texto"
      className={
        design
          ? "sticky top-0 z-[3] flex flex-wrap items-center gap-0.5 border-b border-line md:flex-nowrap md:overflow-x-auto bg-[rgba(10,10,10,0.78)] px-5 py-2 backdrop-blur-[14px] backdrop-saturate-[1.6] [scrollbar-width:none] [&>*]:shrink-0"
          : "flex flex-wrap items-center gap-1 rounded-md border bg-input/20 p-1"
      }
    >
      <ToolbarButton aria-label="Desfazer" disabled={!state.canUndo} className={itemClass} onClick={() => run().undo().run()}>
        <ArrowUUpLeftIcon aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton aria-label="Refazer" disabled={!state.canRedo} className={itemClass} onClick={() => run().redo().run()}>
        <ArrowUUpRightIcon aria-hidden="true" />
      </ToolbarButton>
      <ToolbarSeparator className="mx-1 h-5 w-px bg-border" />

      <Select value={state.block} onValueChange={setBlock}>
        <ToolbarButton render={<SelectTrigger />} aria-label="Tipo de bloco" className={cn(itemClass, "w-auto gap-1 px-2 text-xs")}>
          <SelectValue />
          <CaretUpDownIcon aria-hidden="true" />
        </ToolbarButton>
        <SelectContent className="rounded-md border bg-popover p-1 text-sm shadow-md">
          {blocks.map((block) => (
            <SelectItem key={block.value} value={block.value} className="rounded px-2 py-1 data-[highlighted]:bg-muted">
              {block.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ToolbarSeparator className="mx-1 h-5 w-px bg-border" />

      <Toggle aria-label="Negrito" aria-keyshortcuts="Control+B" pressed={state.bold} className={itemClass} onPressedChange={() => run().toggleBold().run()}>
        <ToggleIcon><TextBIcon /></ToggleIcon>
      </Toggle>
      <Toggle aria-label="Itálico" aria-keyshortcuts="Control+I" pressed={state.italic} className={itemClass} onPressedChange={() => run().toggleItalic().run()}>
        <ToggleIcon><TextItalicIcon /></ToggleIcon>
      </Toggle>
      <Toggle aria-label="Tachado" pressed={state.strike} className={itemClass} onPressedChange={() => run().toggleStrike().run()}>
        <ToggleIcon><TextStrikethroughIcon /></ToggleIcon>
      </Toggle>
      <Toggle aria-label="Código em linha" aria-keyshortcuts="Control+E" pressed={state.code} className={itemClass} onPressedChange={() => run().toggleCode().run()}>
        <ToggleIcon><CodeIcon /></ToggleIcon>
      </Toggle>
      <ToolbarSeparator className="mx-1 h-5 w-px bg-border" />

      <Toggle aria-label="Lista com marcadores" pressed={state.bullet} className={itemClass} onPressedChange={() => run().toggleBulletList().run()}>
        <ToggleIcon><ListBulletsIcon /></ToggleIcon>
      </Toggle>
      <Toggle aria-label="Lista numerada" pressed={state.ordered} className={itemClass} onPressedChange={() => run().toggleOrderedList().run()}>
        <ToggleIcon><ListNumbersIcon /></ToggleIcon>
      </Toggle>
      <ToolbarSeparator className="mx-1 h-5 w-px bg-border" />

      <Popover
        open={linkOpen}
        onOpenChange={(open) => {
          setLinkOpen(open);
          if (open) {
            setHref(state.link);
            setLinkError(null);
          }
        }}
      >
        <ToolbarButton render={<PopoverTrigger />} aria-label="Link" aria-pressed={state.link !== ""} className={itemClass}>
          <LinkIcon aria-hidden="true" />
        </ToolbarButton>
        <PopoverContent className="w-72 space-y-2 rounded-md border bg-popover p-3 text-sm shadow-md">
          <PopoverTitle>Link</PopoverTitle>
          <Field>
            <FieldLabel className="text-xs">Endereço do link</FieldLabel>
            <Input
              value={href}
              onValueChange={(next) => {
                setHref(next);
                setLinkError(null);
              }}
              placeholder="https://"
              aria-invalid={linkError ? true : undefined}
            />
          </Field>
          {linkError ? (
            <p role="alert" className="text-xs text-red-500">
              {linkError}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={applyLink}>
              Aplicar link
            </Button>
            {state.link ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  run().extendMarkRange("link").unsetLink().run();
                  setLinkOpen(false);
                }}
              >
                Remover link
              </Button>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>

      <ToolbarButton aria-label="Inserir tabela" className={itemClass} onClick={() => run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
        <TableIcon aria-hidden="true" />
      </ToolbarButton>
      {state.inTable ? (
        <ToolbarButton aria-label="Excluir tabela" className={cn(itemClass, "w-auto px-2 text-xs")} onClick={() => run().deleteTable().run()}>
          Excluir tabela
        </ToolbarButton>
      ) : null}
      {design ? (
        <>
          <span className="flex-1" />
          <span className="text-faint hidden items-center gap-1.5 text-xs md:flex">
            Digite <kbd className="border-line-3 rounded-[5px] border border-b-2 bg-[#1f1f1f] px-1.5 text-[11px] font-semibold text-soft">/</kbd> para inserir blocos
          </span>
        </>
      ) : null}
    </Toolbar>
  );
}

function blockOf(editor: Editor) {
  if (editor.isActive("heading", { level: 2 })) {return "heading2";}
  if (editor.isActive("heading", { level: 3 })) {return "heading3";}
  if (editor.isActive("blockquote")) {return "blockquote";}
  if (editor.isActive("codeBlock")) {return "codeBlock";}
  return "paragraph";
}
