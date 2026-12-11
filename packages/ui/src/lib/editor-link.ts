import type { Editor } from "@tiptap/core";

/** Only addresses a reader can safely follow: web, mail, or inside the site. */
export const safeLink = /^(https?:\/\/|mailto:|\/|#)/i;

/**
 * Puts a link on the selection (or on the link under the cursor). Returns the message to show
 * when it cannot, and null when the link was applied. Shared by the fixed formatting bar and the
 * floating bar over a selection, so both refuse the same addresses in the same way.
 */
export function applyEditorLink(editor: Editor, address: string): string | null {
  if (!safeLink.test(address)) {
    return "Use um endereço que comece com https://, mailto:, / ou #.";
  }
  // A link needs the text it wraps: with nothing selected and no link under the cursor,
  // setLink would do nothing and say nothing.
  if (editor.state.selection.empty && !editor.isActive("link")) {
    return "Selecione o texto que vira o link.";
  }
  editor.chain().focus().extendMarkRange("link").setLink({ href: address }).run();
  return null;
}
