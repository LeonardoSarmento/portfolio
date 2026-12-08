import { useSyncExternalStore } from "react";

// Whether the side navigation is collapsed to its 4 rem rail (B). A tiny store like search-panel:
// it is UI state, not a page. The column width lives in a CSS variable so the three-column views
// follow without each one reading the store; the 12 rem fallback is what the server renders.
let collapsed = false;
const listeners = new Set<() => void>();

export function toggleSidebar() {
  collapsed = !collapsed;
  if (typeof document !== "undefined") {
    document.documentElement.style.setProperty("--side-w", collapsed ? "4rem" : "12rem");
  }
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
