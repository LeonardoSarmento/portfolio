import { useSyncExternalStore } from "react";

// How the phone reader sets the text (board 46): font, size and spacing, kept in localStorage.
export type ReaderPrefs = { font: "serif" | "sans"; size: number; leading: "compact" | "normal" | "wide" };
export const SIZE_MIN = 13;
export const SIZE_MAX = 20;
const DEFAULTS: ReaderPrefs = { font: "serif", size: 15, leading: "normal" };
const KEY = "reader-prefs";
const LEADING = { compact: 1.55, normal: 1.75, wide: 2 } as const;

let cache: ReaderPrefs | null = null;
const listeners = new Set<() => void>();

function load(): ReaderPrefs {
  if (cache) {return cache;}
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<ReaderPrefs>;
    cache = {
      font: saved.font === "sans" ? "sans" : "serif",
      size: typeof saved.size === "number" ? Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(saved.size))) : DEFAULTS.size,
      leading: saved.leading === "compact" || saved.leading === "wide" ? saved.leading : "normal",
    };
  } catch {
    cache = DEFAULTS;
  }
  return cache;
}

export function setReaderPrefs(patch: Partial<ReaderPrefs>) {
  cache = { ...load(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Private mode: the choice lasts until the page closes.
  }
  for (const l of listeners) {l();}
}

export function useReaderPrefs() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    load,
    () => DEFAULTS,
  );
}

/** CSS variables the phone reader reads (see .inbox-prose in index.css). */
export const readerVars = (p: ReaderPrefs) =>
  ({
    "--reader-font": p.font === "serif" ? "var(--font-serif)" : "var(--font-ui)",
    "--reader-size": `${p.size}px`,
    "--reader-leading": String(LEADING[p.leading]),
  }) as React.CSSProperties;
