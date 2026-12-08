import { useSyncExternalStore } from "react";

// Whether the phone menu drawer is open. UI state like the search panel, not a page: it must not
// enter the history.
let open = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (open === next) {return;}
  open = next;
  for (const listener of listeners) {listener();}
}

export const openDrawer = () => set(true);
export const closeDrawer = () => set(false);

export function useDrawerOpen() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => open,
    () => false,
  );
}
