/**
 * What the help panel (?) lists, written by hand. J, K and Esc are registered in the inbox; the
 * rest in GlobalShortcuts. Change a key there and here together.
 */
import type { TextKey } from "@/i18n/translate";


export const SHORTCUT_GROUPS = [
  {
    title: "shortcuts.reading",
    items: [
      { label: "shortcuts.next", keys: ["J"] },
      { label: "shortcuts.previous", keys: ["K"] },
      { label: "shortcuts.backToList", keys: ["Esc"] },
      { label: "shortcuts.collapseSidebar", keys: ["B"] },
    ],
  },
  {
    title: "shortcuts.navigation",
    items: [
      { label: "shortcuts.goPosts", keys: ["G", "I"] },
      { label: "shortcuts.goProjects", keys: ["G", "P"] },
      { label: "shortcuts.globalSearch", keys: ["Ctrl", "K"] },
      { label: "shortcuts.searchList", keys: ["/"] },
      { label: "shortcuts.write", keys: ["N"] },
      { label: "shortcuts.newMessage", keys: ["C"] },
    ],
  },
] as const satisfies ReadonlyArray<{ title: TextKey; items: ReadonlyArray<{ label: TextKey; keys: ReadonlyArray<string> }> }>;
