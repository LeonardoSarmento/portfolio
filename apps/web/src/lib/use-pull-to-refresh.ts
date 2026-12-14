import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { TouchEvent } from "react";

import { listPostsOptions } from "@/lib/posts";
import { useTRPC } from "@/utils/trpc";

/** How far (in px, after damping) the list must be pulled before letting go refreshes it. */
export const PULL_AT = 64;

/**
 * Pull to refresh (board 43): a finger at the top of the list pulls it down and lets go. Owns the
 * pull distance, the refreshing flag and the list's touch handlers. Offline, nothing is pulled.
 */
export function usePullToRefresh({ online }: { online: boolean }) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const pullStart = useRef<{ x: number; y: number; vertical: boolean | null } | null>(null);
  const pullRef = useRef(0);
  const queryClient = useQueryClient();
  const router = useRouter();
  const trpc = useTRPC();
  const listRef = useRef<HTMLUListElement>(null);

  const setPullBoth = (v: number) => {
    pullRef.current = v;
    setPull(v);
  };

  const refresh = async () => {
    setRefreshing(true);
    // The loader only reads the cache (60 s fresh), so the list query itself has to be refetched.
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: listPostsOptions(trpc).queryKey }).then(() => router.invalidate()),
      new Promise<void>((r) => {
        setTimeout(r, 900);
      }),
    ]);
    setRefreshing(false);
  };

  const touchHandlers = {
    onTouchStart: (e: TouchEvent<HTMLUListElement>) => {
      if (online && !refreshing && (listRef.current?.scrollTop ?? 1) <= 0) {pullStart.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY, vertical: null };}
    },
    onTouchMove: (e: TouchEvent<HTMLUListElement>) => {
      const s = pullStart.current;
      if (s === null) {return;}
      const dx = e.touches[0]!.clientX - s.x;
      const dy = e.touches[0]!.clientY - s.y;
      if (s.vertical === null && Math.hypot(dx, dy) > 8) {s.vertical = dy > 0 && Math.abs(dy) > Math.abs(dx);}
      if (!s.vertical) {return;}
      setPullBoth(dy > 0 ? dy * 0.5 : 0);
    },
    onTouchEnd: () => {
      if (pullStart.current === null) {return;}
      pullStart.current = null;
      const fire = pullRef.current >= PULL_AT;
      setPullBoth(0);
      if (fire) {void refresh();}
    },
  };

  return {
    listRef,
    pull,
    refreshing,
    /** A finger is down on the list: the indicator follows it without a transition. */
    dragging: pullStart.current !== null,
    touchHandlers,
  };
}
