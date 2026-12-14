import { useEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";

import { PathIcon } from "@/components/ui/path-icon";
import { useT } from "@/i18n/react";

/** Width of the two buttons the swipe reveals (Editar, Excluir). */
const ACTIONS = 168;
/** Movement before a touch is read as a swipe (below it the finger may still be tapping or scrolling). */
const SLOP = 8;
/** The iOS sheet curve (gestures skill): steep at the start, so 320 ms still feels quick, and a soft landing. */
const SETTLE = "320ms cubic-bezier(0.32, 0.72, 0, 1)";
const TRASH = "M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6";
const PENCIL = "M4 20l1-5L16 4l4 4L9 19z";

type Gesture = {
  /** Pointer id while a touch is being followed; null when none. */
  id: number | null;
  startX: number;
  startY: number;
  /** How far the buttons were out when the finger came down (they may have been mid-flight): 0 closed, negative open. */
  from: number;
  decided: boolean;
  dragging: boolean;
  /** How far the finger has pulled, as a negative number (0 = closed). */
  x: number;
  lastX: number;
  lastT: number;
  /** Release velocity, px per ms (negative = leftwards). */
  v: number;
  armed: boolean;
  width: number;
  /** A swipe just ended: the click that follows it must not open the post. */
  swallow: boolean;
};

/**
 * A list row that follows a finger swiped to the left (touch and pen, never the mouse). The row itself stays where
 * it is, so its text stays readable; the buttons "Editar" and "Excluir" come in over its right edge, exactly as far
 * as the finger has pulled. Past the buttons the red one takes over the whole row ("Solte para excluir"), and
 * letting go there asks to delete (`onDelete`). Letting go earlier leaves the buttons open or closed, by distance
 * or by how fast the swipe was. The "⋯" menu stays the way in for the keyboard and the mouse.
 *
 * Tracking writes the reveal straight on the element (no React render per move); only the release animates.
 */
export function DraftSwipeRow({
  open,
  onOpenChange,
  onEdit,
  onDelete,
  highlighted,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
  /** The row the preview column shows (wide screens). */
  highlighted?: boolean;
  children: ReactNode;
}) {
  const t = useT();
  const wrap = useRef<HTMLLIElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture>({ id: null, startX: 0, startY: 0, from: 0, decided: false, dragging: false, x: 0, lastX: 0, lastT: 0, v: 0, armed: false, width: 0, swallow: false });

  /** Shows `-x` px of the buttons from the right edge. `x` is 0 (closed) or negative. */
  const place = (x: number, animate: boolean) => {
    const g = gesture.current;
    g.x = x;
    const el = panel.current;
    if (!el) {return;}
    el.style.transition = animate ? `clip-path ${SETTLE}` : "none";
    const width = wrap.current?.clientWidth ?? g.width;
    el.style.clipPath = x === 0 ? "inset(0 0 0 100%)" : `inset(0 0 0 ${Math.max(0, width + x)}px)`;
    if (label.current) {label.current.style.width = `${-x}px`;}
  };

  const arm = (armed: boolean) => {
    const g = gesture.current;
    if (g.armed === armed) {return;}
    g.armed = armed;
    wrap.current?.setAttribute("data-armed", String(armed));
    // A small tick as the swipe crosses the line (where the phone has a motor for it).
    if (armed) {navigator.vibrate?.(8);}
  };

  // The parent closes the row (another one opened, the dialog was cancelled): follow it.
  useEffect(() => {
    const g = gesture.current;
    if (g.dragging) {return;}
    if (!open && g.x !== 0) {
      place(0, true);
      arm(false);
    } else if (open && g.x === 0) {
      place(-ACTIONS, true);
    }
  }, [open]);

  /** How far out the buttons are right now, even in the middle of an animation: the finger can catch them. */
  const current = (): number | null => {
    const el = panel.current;
    const row = wrap.current;
    if (!el || !row) {return null;}
    // "inset(0px 0px 0px 203.5px)": the last number is where the revealed part starts. A mix of % and px (the very first
    // opening, mid-flight) is not a plain number: then the target is the best guess.
    const left = /([\d.]+)px\)$/.exec(getComputedStyle(el).clipPath);
    return left ? -(row.clientWidth - Number(left[1])) : null;
  };

  const down = (event: ReactPointerEvent<HTMLLIElement>) => {
    if (event.pointerType === "mouse" || event.button !== 0) {return;}
    const g = gesture.current;
    // A second finger while one is being followed is not ours: the first one finishes the gesture.
    if (g.id !== null) {return;}
    g.id = event.pointerId;
    g.startX = event.clientX;
    g.startY = event.clientY;
    g.from = Math.min(0, current() ?? g.x);
    g.decided = false;
    g.dragging = false;
    g.swallow = false;
    g.lastX = event.clientX;
    g.lastT = event.timeStamp;
    g.v = 0;
    g.width = wrap.current?.clientWidth ?? 360;
  };

  const move = (event: ReactPointerEvent<HTMLLIElement>) => {
    const g = gesture.current;
    if (g.id !== event.pointerId) {return;}
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    if (!g.decided) {
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) {return;}
      g.decided = true;
      // Mostly sideways: it is ours. Mostly up or down: the list scrolls and we let go.
      if (Math.abs(dx) > Math.abs(dy) * 1.2) {
        g.dragging = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      } else {
        g.id = null;
        return;
      }
    }
    if (!g.dragging) {return;}
    // 1:1 with the finger. Past the far edge it gives way slowly (rubber band); to the right of closed there is nothing.
    const raw = g.from + dx;
    const far = -g.width * 0.95;
    const x = raw > 0 ? 0 : raw < far ? far + (raw - far) * 0.25 : raw;
    place(x, false);
    arm(-x >= Math.max(ACTIONS * 1.7, g.width * 0.5));
    const dt = event.timeStamp - g.lastT;
    if (dt > 0) {
      g.v = 0.6 * g.v + 0.4 * ((event.clientX - g.lastX) / dt);
      g.lastX = event.clientX;
      g.lastT = event.timeStamp;
    }
  };

  const end = (event: ReactPointerEvent<HTMLLIElement>, cancelled: boolean) => {
    const g = gesture.current;
    if (g.id !== event.pointerId) {return;}
    g.id = null;
    if (!g.dragging) {return;}
    g.dragging = false;
    g.swallow = true;
    window.setTimeout(() => { g.swallow = false; }, 400);
    const x = g.x;
    const full = Math.max(ACTIONS * 1.7, g.width * 0.5);
    // Distance or speed: a short, quick flick counts as much as a long, slow drag.
    if (!cancelled && (-x >= full || (g.v < -1.2 && -x > ACTIONS))) {
      place(-ACTIONS, true);
      onOpenChange(true);
      onDelete();
    } else if (!cancelled && (-x > ACTIONS * 0.45 || g.v < -0.4) && g.v < 0.4) {
      place(-ACTIONS, true);
      onOpenChange(true);
    } else {
      place(0, true);
      onOpenChange(false);
    }
    arm(false);
  };

  // A tap on an open row closes it instead of opening the post; the click that ends a swipe does nothing.
  const click = (event: React.MouseEvent) => {
    const g = gesture.current;
    if (g.swallow || g.x < -1) {
      // The buttons are above the row: a click that comes from them is theirs.
      if (panel.current?.contains(event.target as Node)) {return;}
      event.preventDefault();
      event.stopPropagation();
      if (!g.swallow) {
        place(0, true);
        onOpenChange(false);
      }
    }
  };

  return (
    <li
      ref={wrap}
      data-armed="false"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(event) => end(event, false)}
      onPointerCancel={(event) => end(event, true)}
      onClickCapture={click}
      className={`group/swipe border-line relative touch-pan-y overflow-hidden border-b last:border-b-0 ${highlighted ? "xl:bg-row-hover/70" : ""}`}
    >
      {children}
      {/* The buttons lie over the row's right edge and are shown only as far as the finger pulled. */}
      <div ref={panel} inert={!open} className="absolute inset-0 flex justify-end" style={{ clipPath: "inset(0 0 0 100%)" }}>
        <span aria-hidden="true" className="absolute inset-0 bg-red-600" />
        <div className="relative flex h-full transition-opacity duration-150 group-data-[armed=true]/swipe:opacity-0" style={{ width: ACTIONS }}>
          <button type="button" onClick={onEdit} className="flex flex-col items-center justify-center gap-1 bg-[#3a3a3c] text-xs font-semibold text-white" style={{ width: ACTIONS / 2 }}>
            <PathIcon d={PENCIL} size={20} strokeWidth={1.9} />{t("postTools.swipe.edit")}
          </button>
          <button type="button" onClick={onDelete} aria-label={t("postTools.swipe.deletePost")} className="flex flex-col items-center justify-center gap-1 text-xs font-semibold text-white" style={{ width: ACTIONS / 2 }}>
            <PathIcon d={TRASH} size={20} strokeWidth={1.9} />{t("postTools.swipe.delete")}
          </button>
        </div>
        {/* Past the buttons the red takes the whole revealed area, and says what letting go does. */}
        <div
          ref={label}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 flex items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap text-white opacity-0 transition-opacity duration-150 group-data-[armed=true]/swipe:opacity-100"
        >
          <PathIcon d={TRASH} size={20} strokeWidth={1.9} />{t("postTools.swipe.release")}
        </div>
      </div>
    </li>
  );
}
