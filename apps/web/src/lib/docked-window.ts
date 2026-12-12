import { useEffect, useState } from "react";

/** The window's size on a desktop, kept between visits. Docked at the bottom right, it grows up and to the left. */
export const SIZE_MIN = { w: 420, h: 400 };
const SIZE_KEY = "contact-size";
export type Size = { w: number; h: number };

function clampSize(size: Size): Size {
  // The window sits 48 px from the right edge (md:right-12) and keeps 16 px free around the rest.
  const maxW = Math.max(SIZE_MIN.w, window.innerWidth - 48 - 16);
  const maxH = Math.max(SIZE_MIN.h, window.innerHeight - 16);
  return { w: Math.round(Math.min(Math.max(size.w, SIZE_MIN.w), maxW)), h: Math.round(Math.min(Math.max(size.h, SIZE_MIN.h), maxH)) };
}

function readSize(): Size | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SIZE_KEY) ?? "null") as Partial<Size> | null;
    return raw && typeof raw.w === "number" && typeof raw.h === "number" ? clampSize({ w: raw.w, h: raw.h }) : null;
  } catch {
    return null;
  }
}

/**
 * The compose window's size: dragged from its top-left corner (or with the arrow keys), kept between
 * visits, and always inside the screen. It owns only the size; the dialog is the caller's.
 */
export function useDockedWindowSize(dialog: React.RefObject<HTMLDialogElement | null>) {
  const [size, setSize] = useState<Size | null>(readSize);
  const resize = (next: Size | null) => {
    const value = next && clampSize(next);
    setSize(value);
    try {
      if (value) {localStorage.setItem(SIZE_KEY, JSON.stringify(value));}
      else {localStorage.removeItem(SIZE_KEY);}
    } catch {
      // the size just is not kept
    }
  };
  /** Drag the top-left corner: pulling up and to the left makes the window bigger. */
  const startResize = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = dialog.current;
    if (!el) {return;}
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const start = { x: event.clientX, y: event.clientY, ...(({ width, height }) => ({ w: width, h: height }))(el.getBoundingClientRect()) };
    const move = (e: PointerEvent) => resize({ w: start.w + (start.x - e.clientX), h: start.h + (start.y - e.clientY) });
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  };
  const resizeByKey = (event: React.KeyboardEvent) => {
    const el = dialog.current;
    if (!el) {return;}
    const { width, height } = el.getBoundingClientRect();
    const step = event.shiftKey ? 96 : 24;
    const next = {
      ArrowLeft: { w: width + step, h: height },
      ArrowRight: { w: width - step, h: height },
      ArrowUp: { w: width, h: height + step },
      ArrowDown: { w: width, h: height - step },
    }[event.key];
    if (next) {
      event.preventDefault();
      resize(next);
    }
  };
  // The window must stay inside the screen when the screen shrinks.
  useEffect(() => {
    const onResize = () => setSize((current) => (current ? clampSize(current) : current));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return { size, resize, startResize, resizeByKey };
}
