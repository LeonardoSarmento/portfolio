import { useEffect, useRef, useState } from "react";

import { archive, unarchive } from "@/lib/list-state";

/**
 * Archiving from the list (swipe): the post leaves at once, and a short "Desfazer" can bring it back.
 * The offer lasts five seconds; a new archive replaces it.
 */
export function useArchiveUndo() {
  const [undo, setUndo] = useState<string | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const archiveWithUndo = (slug: string) => {
    archive(slug);
    setUndo(slug);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 5000);
  };

  const restore = () => {
    if (undo) {unarchive(undo);}
    setUndo(null);
  };

  return { undo, archiveWithUndo, restore };
}
