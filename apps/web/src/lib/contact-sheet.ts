import { trackAction } from "@/lib/analytics";
import { useSyncExternalStore } from "react";

// The "Nova mensagem" sheet is one for the whole site: any screen opens it (the C key, "Responder",
// the companion, the search) and it closes the same way everywhere (X, a click outside, Esc). It is
// a small store, not a route, so the page behind stays where it is.
type State = { open: boolean; subject?: string };

const CLOSED: State = { open: false };
let state: State = CLOSED;
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  for (const listener of listeners) {listener();}
}

/** Opens the sheet; `subject` fills the subject when the person has not written one yet. */
export function openContact(options?: { subject?: string }) {
  trackAction("contato_aberto");
  set({ open: true, subject: options?.subject });
}

export function closeContact() {
  if (state.open) {set(CLOSED);}
}

export function useContactSheet() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => state,
    () => CLOSED,
  );
}
