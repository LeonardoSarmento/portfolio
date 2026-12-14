import { useSyncExternalStore } from "react";

// The "Ver como" switch of the design (Visitante / Autor), for the signed-in author only: it lets the
// author preview the site as a visitor sees it. It never adds anything for anyone else: a visitor has
// no author UI to switch on (see lib/author.ts). It only changes what is drawn; the server decides.
let visitor = false;
const listeners = new Set<() => void>();

export function setPreviewAsVisitor(next: boolean) {
  if (visitor === next) {return;}
  visitor = next;
  for (const listener of listeners) {listener();}
}

export function usePreviewAsVisitor() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => visitor,
    () => false,
  );
}
