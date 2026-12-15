import { useSyncExternalStore } from "react";

// Whether the side navigation is collapsed to its 4 rem rail (B). A tiny store like search-panel:
// it is UI state, not a page. The server renders it open. On the client the person's choice is kept
// in localStorage, but only where there is room for it: below 1440 px the open sidebar (272 px) plus a 340 px list
// would leave the reading column under ~830 px, so the sidebar is a rail there whatever was chosen (a tablet that
// once had it open would otherwise be squeezed). With no choice yet, wide screens start open.
const KEY = "sidebar:collapsed";
const NARROW = "(max-width: 1439px)";

/**
 * Runs in the <head>, before the first paint: it flags <html> when the sidebar is to be a rail, so the
 * page is born with the right width (index.css) instead of jumping from 272 px to 64 px once React
 * has loaded. The sidebar removes the flag as soon as it has taken over.
 */
export const SIDEBAR_HEAD_SCRIPT = `try{var c=localStorage.getItem('${KEY}');if(matchMedia('${NARROW}').matches||c==='1')document.documentElement.dataset.sidebar='collapsed'}catch(e){}`;

let collapsed = false;
let started = false;
const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) {listener();}
};

const stored = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

function start() {
  started = true;
  const choice = stored();
  const narrow = window.matchMedia(NARROW);
  collapsed = narrow.matches || choice === "1";
  // The rail follows the window while it is resized; on a wide screen the saved choice is back in charge.
  narrow.addEventListener("change", (event) => {
    collapsed = event.matches || stored() === "1";
    emit();
  });
}

export function toggleSidebar() {
  // No room to open it: the rail stays (the phone drawer is the menu there).
  if (window.matchMedia(NARROW).matches) {return;}
  collapsed = !collapsed;
  try {
    localStorage.setItem(KEY, collapsed ? "1" : "0");
  } catch {
    // the choice just is not kept
  }
  emit();
}

function snapshot() {
  if (!started) {start();}
  return collapsed;
}

export function useSidebarCollapsed() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    snapshot,
    () => false,
  );
}
