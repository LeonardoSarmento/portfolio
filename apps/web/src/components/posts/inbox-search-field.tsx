import type { RefObject } from "react";

import { ListSearch } from "@/components/ui/list-search";

/** Desktop search box over the list: filters the rows as the author types. "/" focuses it. */
export function InboxSearchField({
  term,
  onTermChange,
  inputRef,
}: {
  term: string;
  onTermChange: (term: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="hidden px-4 pt-2.5 md:block">
      <ListSearch term={term} onTermChange={onTermChange} hint="/" inputRef={inputRef} />
    </div>
  );
}
