import { useEffect, useSyncExternalStore } from "react";

// Triage state of the list (boards 41-42): which posts were archived or starred on this device. The API has
// no such state: both live in localStorage, per device.
const STARS = "starred-slugs";
const ARCHIVED = "archived-slugs";
const archived = new Set<string>();
const starred = new Set<string>();
// They are loaded after the first client render (see useTriage), so the markup that hydrates matches the
// server's (which cannot read them).
let loaded = false;
function readSet(key: string, into: Set<string>) {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "[]") as unknown;
    if (Array.isArray(data)) {
      for (const x of data) {if (typeof x === "string") {into.add(x);}}
    }
  } catch {
    // Unreadable: start empty.
  }
}
function writeSet(key: string, from: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...from]));
  } catch {
    // Private mode: the change lasts until the page closes.
  }
}
function load() {
  if (loaded) {return;}
  loaded = true;
  readSet(STARS, starred);
  readSet(ARCHIVED, archived);
  emit();
}
let version = 0;
const listeners = new Set<() => void>();
const emit = () => {
  version += 1;
  for (const listener of listeners) {listener();}
};

export const archive = (slug: string) => {
  load();
  archived.add(slug);
  writeSet(ARCHIVED, archived);
  emit();
};
export const unarchive = (slug: string) => {
  load();
  archived.delete(slug);
  writeSet(ARCHIVED, archived);
  emit();
};
export const toggleStar = (slug: string) => {
  load();
  if (!starred.delete(slug)) {starred.add(slug);}
  writeSet(STARS, starred);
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
  // late (code-split) must not see stars or archived posts the server could not, or its markup would not match.
  const live = useSyncExternalStore(() => () => {}, () => true, () => false);
  useEffect(load, []);
  return {
    isArchived: (slug: string) => live && archived.has(slug),
    archivedCount: live ? archived.size : 0,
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
