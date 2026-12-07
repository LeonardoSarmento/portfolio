import { renderHtml } from "@tanstack/markdown/html";

import HardBreak from "@tiptap/extension-hard-break";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";

import { restoreEntities } from "./markdown-source";

// What the visual editor understands. Anything outside this list (raw HTML, comments, task
// lists…) is not a node of the editor, so it could not come back out of it unchanged.

export const editorExtensions = [
  // Underline has no Markdown form, and links are edited from the toolbar, never followed. The hard
  // break is replaced below.
  StarterKit.configure({
    underline: false,
    hardBreak: false,
    link: { openOnClick: false, autolink: false },
  }),
  // The site's renderer (@tanstack/markdown) breaks a line only after a backslash; Tiptap's own
  // two trailing spaces would show a break in the editor and none on the site.
  HardBreak.extend({ renderMarkdown: () => "\\\n" }),
  Table,
  TableRow,
  TableCell,
  TableHeader,
];

const manager = new MarkdownManager({ extensions: editorExtensions });

// The page a Markdown text renders to, measured with the renderer the site itself uses
// (@tanstack/markdown), with only the harmless differences removed, so two texts that read the
// same compare equal and two that do not, do not:
// - whitespace between elements is not content, but inside `<pre>` it is, so code is kept exact;
// - a loose list (`<li><p>`) and a tight one read the same;
// - bold-inside-italic and italic-inside-bold read the same.
export function readableForm(markdown: string) {
  let html = renderHtml(markdown);
  html = html
    .split(/(<pre[\s\S]*?<\/pre>)/)
    .map((part, index) => (index % 2 ? part : part.replaceAll(/\s+/g, " ").replaceAll("> <", "><")))
    .join("");

  let depth = 0;
  let withoutListParagraphs = "";
  for (const piece of html.split(/(<\/?li>|<\/?p>)/)) {
    if (piece === "<li>") {
      depth += 1;
    } else if (piece === "</li>") {
      depth -= 1;
    }
    const isParagraphTag = piece === "<p>" || piece === "</p>";
    if (!(isParagraphTag && depth > 0)) {
      withoutListParagraphs += piece;
    }
  }

  // Space before a nested list or a closing item is layout, not text.
  return withoutListParagraphs
    .replaceAll(/\s+(<(?:\/li|ul|ol)>)/g, "$1")
    .replaceAll(/<em><strong>([\s\S]*?)<\/strong><\/em>/g, "<strong><em>$1</em></strong>")
    .trim();
}

/** Markdown → editor document → Markdown, the way the visual editor would write it back. */
export function throughTheEditor(markdown: string) {
  return restoreEntities(manager.serialize(manager.parse(markdown)));
}

// The visual editor parses and writes the whole text on every open and mode switch. Beyond these
// limits that work is no longer instant (Tiptap's parser is superlinear on dense emphasis: tens of
// thousands of `_` took minutes), so such a text stays in the Markdown mode.
export const VISUAL_MAX_LENGTH = 60_000;
export const VISUAL_MAX_EMPHASIS_MARKS = 2000;

// True when opening `markdown` in the visual editor and writing it back would not change what
// readers see. A text that fails stays in the Markdown mode, byte for byte.
export function survivesTheEditor(markdown: string) {
  if (markdown.length > VISUAL_MAX_LENGTH) {
    return false;
  }
  if ((markdown.match(/[*_]/g)?.length ?? 0) > VISUAL_MAX_EMPHASIS_MARKS) {
    return false;
  }
  try {
    return readableForm(markdown) === readableForm(throughTheEditor(markdown));
  } catch {
    return false;
  }
}
