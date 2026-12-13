import { useRef, useState } from "react";
import type { ReactNode } from "react";

import { ICON, PathIcon } from "@/components/ui/path-icon";

const ACTION = 88;
const OPEN = ACTION * 2;

/**
 * Swipe to act (board 41): drag a row left with a finger to reveal Favoritar and Arquivar.
 * Touch only, so a mouse or keyboard never sees it; the same actions exist as buttons in the
 * reading pane (they share `lib/list-state`). Only transform moves, and a drag follows the finger 1:1.
 */
export function SwipeRow({
  children,
  starred,
  onStar,
  onArchive,
  archived = false,
}: {
  children: ReactNode;
  starred: boolean;
  onStar: () => void;
  onArchive: () => void;
  /** The post is already archived: the action puts it back. */
  archived?: boolean;
}) {
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; from: number; locked: boolean | null } | null>(null);
  const moved = useRef(false);

  const down = (e: React.PointerEvent) => {
    if (e.pointerType !== "touch") {return;}
    start.current = { x: e.clientX, y: e.clientY, from: x, locked: null };
    moved.current = false;
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) {return;}
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (s.locked === null && Math.hypot(dx, dy) > 8) {s.locked = Math.abs(dx) > Math.abs(dy);}
    if (!s.locked) {return;}
    moved.current = true;
    setDragging(true);
    setX(Math.max(-OPEN - 24, Math.min(0, s.from + dx)));
  };
  const up = () => {
    const s = start.current;
    start.current = null;
    if (!s?.locked) {return;}
    setDragging(false);
    setX((v) => (v < -ACTION ? -OPEN : 0));
  };

  const act = "flex flex-col items-center justify-center gap-1 text-xs font-semibold";
  return (
    <div className="border-line relative overflow-hidden border-b">
      <div className="absolute inset-y-0 right-0 flex" aria-hidden={x === 0 || undefined}>
        <button
          type="button"
          tabIndex={x === 0 ? -1 : 0}
          onClick={() => { onStar(); setX(0); }}
          className={`${act} bg-warn-bg text-warn`}
          style={{ width: ACTION }}
        >
          <PathIcon d={ICON.star} size={22} strokeWidth={1.8} />
          {starred ? "Desfavoritar" : "Favoritar"}
        </button>
        <button
          type="button"
          tabIndex={x === 0 ? -1 : 0}
          onClick={() => { setX(0); onArchive(); }}
          className={`${act} bg-archive-bg text-signal-softer`}
          style={{ width: ACTION }}
        >
          <PathIcon d={ICON.archive} size={22} strokeWidth={1.8} />
          {archived ? "Desarquivar" : "Arquivar"}
        </button>
      </div>
      <div
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => {
          if (moved.current) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = false;
          } else if (x !== 0) {
            // A tap on an open row closes it instead of opening the post.
            e.preventDefault();
            e.stopPropagation();
            setX(0);
          }
        }}
        className="bg-background relative [touch-action:pan-y]"
        style={{
          transform: `translateX(${x}px)`,
          transition: dragging ? "none" : "transform 260ms cubic-bezier(.32,.72,0,1)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
