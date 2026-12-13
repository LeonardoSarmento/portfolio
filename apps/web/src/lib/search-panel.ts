import { useSyncExternalStore } from "react";

import { trackAction } from "@/lib/analytics";

// Whether the global search panel (Ctrl K) is open. A tiny store, not router state: the panel is not
// a page and must not enter the history. Other components read it to stand down while it is open
// (the inbox's Esc shortcut, for one).
let open = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (open === next) {return;}
  open = next;
  for (const listener of listeners) {listener();}
}

export const openSearch = () => {
  if (!open) {trackAction("busca_aberta");}
  set(true);
};
export const closeSearch = () => set(false);

export function useSearchOpen() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => open,
    () => false,
  );
}
