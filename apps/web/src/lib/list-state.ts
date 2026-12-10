import { useEffect, useSyncExternalStore } from "react";

// Simulated triage state of the phone list (boards 41-42): which posts were archived or starred on
// this device. The API has no such state yet: archiving lives in memory, the stars in localStorage.
const archived = new Set<string>();
const STARS = "starred-slugs";
const starred = new Set<string>();
// The stars live in localStorage, but they are loaded after the first client render (see useTriage),
// so the markup that hydrates matches the server's (which cannot read them).
let starsLoaded = false;
function loadStars() {
  if (starsLoaded) {return;}
  starsLoaded = true;
  try {
    const data = JSON.parse(localStorage.getItem(STARS) ?? "[]") as unknown;
    if (Array.isArray(data)) {
      for (const x of data) {if (typeof x === "string") {starred.add(x);}}
    }
  } catch {
    // Unreadable: start without stars.
  }
  emit();
}
let version = 0;
const listeners = new Set<() => void>();
const emit = () => {
  version += 1;
  for (const listener of listeners) {listener();}
};

export const archive = (slug: string) => {
  archived.add(slug);
  emit();
};
export const unarchive = (slug: string) => {
  archived.delete(slug);
  emit();
};
export const toggleStar = (slug: string) => {
  loadStars();
  if (!starred.delete(slug)) {starred.add(slug);}
  try {
    localStorage.setItem(STARS, JSON.stringify([...starred]));
  } catch {
    // Private mode: the star lasts until the page closes.
  }
  emit();
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Re-renders when a post is archived or starred; read the sets through the returned helpers. */
export function useTriage() {
  useSyncExternalStore(subscribe, () => version, () => 0);
  // False while the page hydrates (the server's own answer), true afterwards: a route that hydrates
  // late (code-split) must not see stars the server could not, or its markup would not match.
  const live = useSyncExternalStore(() => () => {}, () => true, () => false);
  useEffect(loadStars, []);
  return {
    isArchived: (slug: string) => archived.has(slug),
    isStarred: (slug: string) => live && starred.has(slug),
    starredCount: live ? starred.size : 0,
  };
}

/** navigator.onLine as a store (board 44). Server and first client render assume online. */
export function useOnline() {
  return useSyncExternalStore(
    (listener) => {
      window.addEventListener("online", listener);
      window.addEventListener("offline", listener);
      return () => {
        window.removeEventListener("online", listener);
        window.removeEventListener("offline", listener);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}
