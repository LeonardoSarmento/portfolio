import { useSyncExternalStore } from "react";

// Simulated triage state of the phone list (boards 41-42): which posts were archived or starred on
// this device. The API has no such state yet, so it lives in memory, like the design shows it.
const archived = new Set<string>();
const starred = new Set<string>();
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
  if (!starred.delete(slug)) {starred.add(slug);}
  emit();
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Re-renders when a post is archived or starred; read the sets through the returned helpers. */
export function useTriage() {
  useSyncExternalStore(subscribe, () => version, () => 0);
  return { isArchived: (slug: string) => archived.has(slug), isStarred: (slug: string) => starred.has(slug) };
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
