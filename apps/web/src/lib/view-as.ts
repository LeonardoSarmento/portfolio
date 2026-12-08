import { useSyncExternalStore } from "react";

// The "Ver como" switch of the design (Visitante / Autor): a demo control that shows the author's
// extra UI (Escrever post, Rascunhos, Editar) to a visitor. It only changes what is drawn; the
// server still decides who may write (ADR 0016).
let author = false;
const listeners = new Set<() => void>();

export function setViewAsAuthor(next: boolean) {
  if (author === next) {return;}
  author = next;
  for (const listener of listeners) {listener();}
}

export function useViewAsAuthor() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => author,
    () => false,
  );
}
