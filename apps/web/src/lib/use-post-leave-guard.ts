import { useBlocker } from "@tanstack/react-router";
import { useRef } from "react";
import type { RefObject } from "react";

/**
 * Asks before leaving a post with unsaved changes. The editor's own moves (after a save, a publish, a
 * delete) go through `goTo` and are never the leaving to warn about. Returns the dialog's state and actions.
 */
export function usePostLeaveGuard(signatureRef: RefObject<string>, savedRef: RefObject<string>) {
  const selfNavigating = useRef(false);
  const leaving = useRef(false);

  async function goTo(move: () => Promise<void>) {
    selfNavigating.current = true;
    try {
      await move();
    } finally {
      selfNavigating.current = false;
    }
  }

  const blocker = useBlocker({
    shouldBlockFn: () => !selfNavigating.current && signatureRef.current !== savedRef.current,
    enableBeforeUnload: () => signatureRef.current !== savedRef.current,
    withResolver: true,
  });

  return {
    goTo,
    dialog: {
      open: blocker.status === "blocked",
      onOpenChange: (open: boolean) => {
        if (!open && !leaving.current) {blocker.reset?.();}
      },
      onStay: () => blocker.reset?.(),
      onLeave: () => {
        leaving.current = true;
        blocker.proceed?.();
      },
    },
  };
}
