import { useSyncExternalStore } from "react";

// The site's colour theme: light, dark, or whatever the device prefers. A tiny store like sidebar.ts: it is UI
// state kept in localStorage, not a page. The server renders the default (dark); THEME_HEAD_SCRIPT sets the real
// one before the first paint, so a light visitor never sees a dark flash.
export type ThemeChoice = "light" | "dark" | "system";
export const THEMES: ReadonlyArray<ThemeChoice> = ["light", "dark", "system"];
export const DEFAULT_THEME: ThemeChoice = "dark";

const KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Runs in the <head>, before the first paint (same rule as `applyTheme`, which is the tested copy). */
export const THEME_HEAD_SCRIPT = `try{var t=localStorage.getItem('${KEY}')||'${DEFAULT_THEME}';var d=t==='dark'||(t==='system'&&matchMedia('${DARK_QUERY}').matches);var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light'}catch(e){}`;

export const isThemeChoice = (value: unknown): value is ThemeChoice => THEMES.includes(value as ThemeChoice);

/** Whether a choice means the dark palette, given what the device prefers. */
export const isDark = (choice: ThemeChoice, systemPrefersDark: boolean) => (choice === "system" ? systemPrefersDark : choice === "dark");

let choice: ThemeChoice = DEFAULT_THEME;
let started = false;
const listeners = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) {listener();}
};

function apply() {
  const dark = isDark(choice, window.matchMedia(DARK_QUERY).matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

function start() {
  started = true;
  try {
    const saved = localStorage.getItem(KEY);
    choice = isThemeChoice(saved) ? saved : DEFAULT_THEME;
  } catch {
    choice = DEFAULT_THEME;
  }
  // "System" follows the device while the page is open.
  window.matchMedia(DARK_QUERY).addEventListener("change", () => {
    if (choice === "system") {
      apply();
      emit();
    }
  });
}

export function setTheme(next: ThemeChoice) {
  if (!started) {start();}
  choice = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // the choice just is not kept
  }
  apply();
  emit();
}

function snapshot() {
  if (!started) {start();}
  return choice;
}

export function useTheme(): ThemeChoice {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    snapshot,
    () => DEFAULT_THEME,
  );
}
