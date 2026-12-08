import { useSyncExternalStore } from "react";

// Whether the keyboard help panel (?) is open. UI state like the search panel: other screens read
// it to stand down their own keys while it is open.
let open = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (open === next) {return;}
  open = next;
  for (const listener of listeners) {listener();}
}

export const openHelp = () => set(true);
export const closeHelp = () => set(false);
export const toggleHelp = () => set(!open);

export function useHelpOpen() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => open,
    () => false,
  );
}
