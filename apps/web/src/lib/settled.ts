/** What counts as the person starting to use the page. */
const FIRST_USE = ["pointerdown", "pointermove", "keydown", "touchstart", "wheel", "focusin"] as const;
/** How long after the page has loaded the work that can wait starts anyway (a person who only reads). */
const SETTLE_MS = 1800;

let used: Promise<void> | undefined;
let settled: Promise<void> | undefined;

/** Resolves on the next idle moment, not inside the task that called it. */
function idle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(() => resolve(), { timeout: 1000 });
    } else {
      window.setTimeout(resolve, 0);
    }
  });
}

/**
 * Resolves when the person uses the page for the first time (a touch, a pointer move, a key, the wheel). Never resolves
 * for someone who has not touched it: what is meant for people who engage (the first-visit tips) waits for this.
 * On the server it never resolves either.
 */
export function whenUsed(): Promise<void> {
  if (typeof window === "undefined") {
    return new Promise(() => {});
  }
  used ??= new Promise<void>((resolve) => {
    const done = () => {
      for (const type of FIRST_USE) {
        window.removeEventListener(type, done, true);
      }
      void idle().then(resolve);
    };
    for (const type of FIRST_USE) {
      window.addEventListener(type, done, { capture: true, passive: true, once: true });
    }
  });
  return used;
}

/**
 * Resolves once the page has settled: the person used it for the first time, or a moment has passed since it loaded.
 * The things that are not the first paint and not the first answer to a touch (the cat's drawing, the résumé's PDF, the
 * shortcut and search panels) wait for it, so they never share the main thread with making the page respond.
 * On the server it never resolves. Asking again after it has resolved is immediate.
 */
export function whenSettled(): Promise<void> {
  if (typeof window === "undefined") {
    return new Promise(() => {});
  }
  settled ??= new Promise<void>((resolve) => {
    void whenUsed().then(resolve);
    const afterLoad = () => window.setTimeout(() => void idle().then(resolve), SETTLE_MS);
    if (document.readyState === "complete") {
      afterLoad();
    } else {
      window.addEventListener("load", afterLoad, { once: true });
    }
  });
  return settled;
}
