import { readingMinutes } from "@portfolio/ui/lib/markdown-outline";
import { useEffect, useState } from "react";

import { saveProgress } from "@/lib/library";

/**
 * Reading progress (board 45): the thin bar at the top of the phone screen follows the scroll of
 * <main>. It owns its state, so a scroll re-renders only this bar, never the post (and its
 * highlighted code); one update per frame.
 */
export function ProgressBar({ scope, reset, post }: { scope: React.RefObject<HTMLElement | null>; reset: string; post: { slug: string; subject: string; body: string } }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const el = scope.current?.closest("main");
    if (!el) {return;}
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = el.scrollHeight - el.clientHeight;
      const ratio = max > 0 ? Math.min(1, el.scrollTop / max) : 0;
      setProgress(ratio);
      // "Continuar lendo" (sidebar and drawer) remembers how far the person got.
      saveProgress(post, ratio, readingMinutes(post.body));
    };
    const onScroll = () => {
      if (frame === 0) {frame = requestAnimationFrame(update);}
    };
    update();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
    // `post` is a new object each render; `reset` (the slug) is what says the post changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, reset]);
  return (
    <div aria-hidden="true" className="bg-line h-[3px]">
      <div className="bg-signal h-full rounded-r-sm" style={{ width: `${progress * 100}%` }} />
    </div>
  );
}
