import { useEffect, useState } from "react";
import type { ComponentType } from "react";

import { whenSettled } from "@/lib/settled";

// Keys pressed while the deferred pieces are still being fetched (a shortcut typed the moment the page opens) are kept and
// replayed once the last of them is in place, so the first keystroke is never lost.
const keys: Array<{ init: KeyboardEventInit; original: KeyboardEvent }> = [];
let pending = 0;

const editable = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

function remember(event: KeyboardEvent) {
  // Only what a shortcut can be: a single character, or a character with Ctrl/Cmd. Never typing into a field.
  const shortcut = event.key.length === 1;
  if (event.repeat || !shortcut || editable(event.target) || keys.length >= 4) {
    return;
  }
  const { key, code, ctrlKey, metaKey, altKey, shiftKey } = event;
  keys.push({ init: { key, code, ctrlKey, metaKey, altKey, shiftKey, bubbles: true, cancelable: true }, original: event });
}

function begin() {
  if (pending++ === 0) {
    delete document.documentElement.dataset.panels;
    window.addEventListener("keydown", remember, true);
  }
}

function end() {
  if (--pending > 0) {
    return;
  }
  window.removeEventListener("keydown", remember, true);
  // For the proofs (and anyone curious): every deferred piece is in place.
  document.documentElement.dataset.panels = "ready";
  const replay = keys.splice(0);
  if (replay.length > 0) {
    // Two frames: the pieces have rendered and registered their keys by then.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        for (const { init, original } of replay) {
          // A key something already answered (a list that moved on "j") is not answered twice.
          if (!original.defaultPrevented) {
            (document.activeElement ?? document).dispatchEvent(new KeyboardEvent("keydown", init));
          }
        }
      }),
    );
  }
}

/**
 * A piece of the page nobody sees in the first moments (the shortcuts, the search panel, the sheets that open on demand):
 * its code is a separate file, fetched as soon as the browser is idle after the page is up, so it never competes with
 * the first paint or with hydrating what is on screen. `after` staggers the pieces, so they do not all land in one long
 * task. Nothing is drawn by the server for it.
 */
export function Deferred({ load, after = 0, settled = false }: { load: () => Promise<{ default: ComponentType }>; after?: number; /** Wait for the page to settle (the first touch, or a moment after it loaded) instead of the next idle moment: for what only matters once the person acts. */ settled?: boolean }) {
  const [Loaded, setLoaded] = useState<ComponentType | null>(null);
  useEffect(() => {
    let current = true;
    let timer: number | undefined;
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        end();
      }
    };
    begin();
    const run = () => {
      timer = window.setTimeout(() => {
        load()
          .then((module) => {
            if (current) {
              setLoaded(() => module.default);
            }
          })
          .catch(() => undefined)
          .finally(finish);
      }, after);
    };
    if (settled) {
      void whenSettled().then(run);
      return () => {
        current = false;
        window.clearTimeout(timer);
        finish();
      };
    }
    const idle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(run, { timeout: 1500 }) : window.setTimeout(run, 500);
    return () => {
      current = false;
      window.clearTimeout(timer);
      if (typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idle);
      }
      finish();
    };
    // `load` is a constant arrow at the call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return Loaded ? <Loaded /> : null;
}
