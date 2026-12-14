// The blocks the "/" menu of the visual editor can insert. Only blocks that the site's own renderer
// shows and that the editor can write back as Markdown without loss (lib/markdown-fidelity.ts):
// callouts, task lists and images are left out until the renderer (and, for images, storage) knows them.

export type SlashBlock = {
  id: "paragraph" | "heading2" | "heading3" | "bullet" | "ordered" | "quote" | "code" | "table" | "divider";
  label: string;
  /** Extra words that also find the block ("titulo" finds "Título grande"). */
  keywords: string;
  hint: string;
};

export const SLASH_BLOCKS: ReadonlyArray<SlashBlock> = [
  { id: "paragraph", label: "Texto", keywords: "paragrafo texto normal", hint: "Parágrafo comum" },
  { id: "heading2", label: "Título grande", keywords: "titulo heading h2 cabecalho", hint: "Seção do post" },
  { id: "heading3", label: "Título pequeno", keywords: "subtitulo heading h3", hint: "Subseção" },
  { id: "bullet", label: "Lista com marcadores", keywords: "lista bullets topicos", hint: "" },
  { id: "ordered", label: "Lista numerada", keywords: "lista numeros passos", hint: "" },
  { id: "quote", label: "Citação", keywords: "citacao quote blockquote", hint: "" },
  { id: "code", label: "Bloco de código", keywords: "codigo code pre", hint: "" },
  { id: "table", label: "Tabela", keywords: "tabela table grade", hint: "3 × 3, com cabeçalho" },
  { id: "divider", label: "Divisor", keywords: "divisor linha separador hr", hint: "Linha horizontal" },
];

const plain = (text: string) => text.normalize("NFD").replaceAll(/[̀-ͯ]/g, "").toLowerCase();

/**
 * The blocks with a word of the name or keywords that STARTS with what was typed after the "/" (all
 * of them when it is empty). By word start, not anywhere: "/ta" is "Tabela", not "lisTA" or "ciTAção".
 */
export function filterBlocks(query: string, blocks: ReadonlyArray<SlashBlock> = SLASH_BLOCKS) {
  const needle = plain(query.trim());
  if (!needle) {
    return [...blocks];
  }
  return blocks.filter((block) => plain(`${block.label} ${block.keywords}`).split(/\s+/).some((word) => word.startsWith(needle)));
}

/**
 * What was typed in a line, up to the cursor, when it is a "/" menu request: a "/" that starts the
 * line, followed by letters only. Anything else (a path, a URL, "and/or" in a sentence) is not.
 */
export function slashQuery(textBeforeCursor: string): string | null {
  const match = /^\/([\p{L}\d]{0,20})$/u.exec(textBeforeCursor);
  return match ? match[1]! : null;
}
