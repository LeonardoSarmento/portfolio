import { TRPCClientError } from "@trpc/client";
import { useSyncExternalStore } from "react";

// Board 51: the author's session ended while a page was open. Any author request that answers
// UNAUTHORIZED raises this flag; the sheet in the root layout shows it until the person signs in
// again or dismisses it.
let expired = false;
const listeners = new Set<() => void>();
const set = (value: boolean) => {
  if (expired === value) {return;}
  expired = value;
  for (const l of listeners) {l();}
};

export const dismissSessionExpired = () => set(false);

/** Call from the query and mutation caches: true when the error was the ended session. */
export function noteSessionExpired(error: unknown) {
  const is = error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED";
  // Browser only: a module flag on the server would leak between requests.
  if (is && typeof window !== "undefined") {set(true);}
  return is;
}

export const useSessionExpired = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => expired,
    () => false,
  );
