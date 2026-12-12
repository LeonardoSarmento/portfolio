import type { RefObject } from "react";

import { ICON, PathIcon } from "@/components/ui/path-icon";

/** The search box over a list: filters its rows as you type. `hint` is the key that focuses it, when there is one. */
export function ListSearch({
  term,
  onTermChange,
  placeholder = "Buscar nesta lista",
  hint,
  inputRef,
}: {
  term: string;
  onTermChange: (term: string) => void;
  placeholder?: string;
  hint?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  return (
    <label className="border-line-2 bg-field text-dim flex h-9 items-center gap-2 rounded-lg border px-2.5">
      <PathIcon d={ICON.search} size={16} strokeWidth={2} />
      <input
        ref={inputRef}
        value={term}
        onChange={(e) => onTermChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="placeholder:text-dim min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none"
      />
      {hint ? <kbd className="border-line-3 rounded-sm border px-1.5 py-px font-ui text-[11px]">{hint}</kbd> : null}
    </label>
  );
}
