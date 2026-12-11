import { useSyncExternalStore } from "react";

// What a phone visitor has already been told (boards 48 and 49), kept in localStorage so each
// sheet shows once per device. Server and first client render assume "seen", so nothing flashes.
/** "editor-tips" is the author's strip above the editor, not a phone sheet. */
export type SeenKey = "tips" | "install" | "editor-tips" | "splash";

const listeners = new Set<() => void>();
const memory = new Set<string>();

function read(key: string) {
  try {
    return localStorage.getItem(`seen:${key}`) === "1" || memory.has(key);
  } catch {
    return memory.has(key);
  }
}

export function markSeen(key: SeenKey) {
  memory.add(key);
  try {
    localStorage.setItem(`seen:${key}`, "1");
  } catch {
    // Private mode: the sheet stays hidden until the page closes.
  }
  for (const l of listeners) {l();}
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useSeen = (key: SeenKey) =>
  useSyncExternalStore(subscribe, () => read(key), () => true);

const phone = "(max-width: 47.99rem)";
/** True on a phone-sized screen; false on the server. */
export function useIsPhone() {
  return useSyncExternalStore(
    (l) => {
      const q = window.matchMedia(phone);
      q.addEventListener("change", l);
      return () => q.removeEventListener("change", l);
    },
    () => window.matchMedia(phone).matches,
    () => false,
  );
}

/** iPhone/iPad Safari outside the installed app, the only place the "Add to Home Screen" steps apply. */
export function canShowInstallSteps() {
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua);
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  return ios && !standalone;
}
