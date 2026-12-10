import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

/**
 * The phone bottom sheet of the design (12, 13): a native modal <dialog> pinned to the bottom, with
 * a drag handle, rounded top corners and a dimmed backdrop; the sheet rises on the drawer curve
 * and leaves at once. Esc and a tap on the backdrop close it.
 */
export function BottomSheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    const el = dialog.current;
    if (!el) {return;}
    if (open && !el.open) {
      el.showModal();
      el.focus({ preventScroll: true });
    }
    if (!open && el.open) {el.close();}
  }, [open]);
  // A modal <dialog> hidden by `md:hidden` stays modal and would freeze a desktop page: close it.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) {return;}
    const wide = window.matchMedia("(min-width: 48rem)");
    const onChange = () => wide.matches && closeRef.current();
    onChange();
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, [open]);
  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label={label}
      // Only a close the person made (Esc, backdrop): when the parent already set `open` to false
      // the close is its own, and calling onClose would undo whatever it navigated to meanwhile.
      onClose={() => openRef.current && onClose()}
      onClick={(event) => {
        if (event.target === dialog.current) {onClose();}
      }}
      className="outline-none bottom-sheet bg-field-2 text-foreground border-line-2 m-0 mt-auto max-h-[92svh] w-full max-w-none rounded-t-[22px] border-t p-0 backdrop:bg-black/60 md:hidden"
    >
      <div className="overflow-y-auto px-5 pt-2.5 pb-6">
        <div aria-hidden="true" className="bg-line-3 mx-auto mb-3.5 h-[5px] w-10 rounded-[3px]" />
        {children}
      </div>
    </dialog>
  );
}
