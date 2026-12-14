import { useMemo, useSyncExternalStore } from "react";

// The reader's own shelves (boards 01 and 16): "Ler depois" and "Continuar lendo". Like the read marks
// and the stars, the API keeps no such state for a visitor, so it lives in this browser's localStorage.

export type Vista = "nao-lidas" | "favoritos" | "ler-depois" | "arquivadas";
export const parseVista = (value: unknown): Vista | undefined =>
  value === "nao-lidas" || value === "favoritos" || value === "ler-depois" || value === "arquivadas" ? value : undefined;

const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) {l();}
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode or full storage: the choice lasts until the page closes.
  }
};

// ---- Ler depois ----
const LATER = "read-later";
let laterRaw: string | null | undefined;
const laterSnapshot = () => (laterRaw === undefined ? (laterRaw = read(LATER)) : laterRaw);
const parseSlugs = (raw: string | null): ReadonlySet<string> => {
  try {
    const data = JSON.parse(raw ?? "[]") as unknown;
    return new Set(Array.isArray(data) ? data.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
};

export function toggleReadLater(slug: string) {
  const next = new Set(parseSlugs(laterSnapshot()));
  if (!next.delete(slug)) {next.add(slug);}
  laterRaw = JSON.stringify([...next]);
  write(LATER, laterRaw);
  emit();
}

/** The slugs saved for later; stable between renders until the shelf changes. */
export function useReadLater() {
  const raw = useSyncExternalStore(subscribe, laterSnapshot, () => null);
  return useMemo(() => parseSlugs(raw), [raw]);
}

// ---- Continuar lendo ----
export type Resume = { slug: string; subject: string; ratio: number; minutesLeft: number };
const RESUME = "resume-reading";
let resumeRaw: string | null | undefined;
const resumeSnapshot = () => (resumeRaw === undefined ? (resumeRaw = read(RESUME)) : resumeRaw);

/** Remembers how far the person got in a post. Near the start or the end it does not count as "reading". */
export function saveProgress(post: { slug: string; subject: string }, ratio: number, minutesTotal: number) {
  const current = resumeSnapshot();
  if (ratio < 0.03 || ratio > 0.97) {
    // Finished (or never started): forget it if it was this post.
    if (ratio > 0.97 && current && (JSON.parse(current) as Resume).slug === post.slug) {
      resumeRaw = null;
      try {
        localStorage.removeItem(RESUME);
      } catch {
        // Nothing to clear in private mode.
      }
      emit();
    }
    return;
  }
  const next: Resume = { slug: post.slug, subject: post.subject, ratio: Math.round(ratio * 100) / 100, minutesLeft: Math.max(1, Math.ceil(minutesTotal * (1 - ratio))) };
  const text = JSON.stringify(next);
  if (text === current) {return;}
  resumeRaw = text;
  write(RESUME, text);
  emit();
}

export function useResume(): Resume | null {
  const raw = useSyncExternalStore(subscribe, resumeSnapshot, () => null);
  return useMemo(() => {
    try {
      const data = raw ? (JSON.parse(raw) as Partial<Resume>) : null;
      return data && typeof data.slug === "string" && typeof data.subject === "string" && typeof data.ratio === "number" ? (data as Resume) : null;
    } catch {
      return null;
    }
  }, [raw]);
}
