import { useSyncExternalStore } from "react";

// Which posts this browser has opened. The design shows a green dot on the ones not read yet and a
// "Não lidos" switch; the server keeps no read state for visitors, so it lives here, in
// localStorage. Simulated in the sense that it is per browser, not per person.
const KEY = "read-slugs";
const none: ReadonlySet<string> = new Set();
let cache: ReadonlySet<string> | null = null;
const listeners = new Set<() => void>();

function load(): ReadonlySet<string> {
  if (cache) {return cache;}
  try {
    cache = new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]") as Array<string>);
  } catch {
    cache = new Set();
  }
  return cache;
}

export function markRead(slug: string) {
  const current = load();
  if (current.has(slug)) {return;}
  cache = new Set([...current, slug]);
  try {
    localStorage.setItem(KEY, JSON.stringify([...cache]));
  } catch {
    // Private mode or full storage: the dot just comes back on the next visit.
  }
  for (const listener of listeners) {listener();}
}

export function useReadSlugs() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    load,
    () => none,
  );
}
