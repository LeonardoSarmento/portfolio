import type { ContactFormInput } from "@portfolio/api/schemas/message";
import { useMemo, useSyncExternalStore } from "react";

// Board 52: a contact message written without a connection waits here, in localStorage, and is
// sent by `ContactQueueFlusher` as soon as the page is online again. One message at a time.
export type QueuedMessage = Omit<ContactFormInput, "from">;
const KEY = "contact-queue";
const listeners = new Set<() => void>();
let raw: string | null | undefined;

function snapshot() {
  if (raw === undefined) {
    try {
      raw = localStorage.getItem(KEY);
    } catch {
      raw = null;
    }
  }
  return raw;
}

function write(message: QueuedMessage | null) {
  raw = message ? JSON.stringify(message) : null;
  try {
    if (raw) {localStorage.setItem(KEY, raw);} else {localStorage.removeItem(KEY);}
  } catch {
    // Private mode: the message waits in memory until the page closes.
  }
  for (const l of listeners) {l();}
}

export const enqueueMessage = (message: QueuedMessage) => write(message);
export const clearQueue = () => write(null);

/** Parses what is stored; anything that is not a message with a subject counts as no message. */
function parse(value: string | null): QueuedMessage | null {
  if (!value) {return null;}
  try {
    const data = JSON.parse(value) as Partial<QueuedMessage> | null;
    return data && typeof data.subject === "string" && typeof data.body === "string" ? (data as QueuedMessage) : null;
  } catch {
    return null;
  }
}

export const queuedMessage = () => parse(snapshot());

/** The waiting message, or null. Re-renders when it is queued, sent or cancelled. */
export function useQueuedMessage() {
  const value = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    snapshot,
    () => null,
  );
  // Parsed once per stored value, so the object keeps its identity between renders.
  return useMemo(() => parse(value), [value]);
}
