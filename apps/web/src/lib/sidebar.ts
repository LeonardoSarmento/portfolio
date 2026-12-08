import { useSyncExternalStore } from "react";

// Whether the side navigation is collapsed to its 4 rem rail (B). A tiny store like search-panel:
// it is UI state, not a page; the server renders it open.
let collapsed = false;
const listeners = new Set<() => void>();

export function toggleSidebar() {
  collapsed = !collapsed;
  for (const listener of listeners) {listener();}
}

export function useSidebarCollapsed() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => collapsed,
    () => false,
  );
}
