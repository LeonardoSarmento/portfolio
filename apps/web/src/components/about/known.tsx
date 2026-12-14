import type { ReactNode } from "react";

/** A fact the author has not given yet: shown as a visible placeholder, not as an invented value. */
export function Placeholder({ children }: { children: ReactNode }) {
  return <span className="text-dim" data-placeholder>[{children}]</span>;
}

export function Known({ value, placeholder }: { value: string | null; placeholder: string }) {
  return value ? value : <Placeholder>{placeholder}</Placeholder>;
}
