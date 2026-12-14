import { Link } from "@tanstack/react-router";

import { useT } from "@/i18n/react";
import { EmptyListState, btnGhost } from "@/components/ui/states";
import type { Vista } from "@/lib/library";

/** The list with nothing in it: says which labels are filtering, and offers to clear the filters when any are set. */
export function InboxEmpty({
  labelList,
  filtersActive,
  vista,
  onClearFilters,
}: {
  labelList: Array<string>;
  /** A label, period, unread switch or search term narrows the list. */
  filtersActive: boolean;
  vista?: Vista;
  /** Resets the unread switch and the search term, then the link goes to the unfiltered list. */
  onClearFilters: () => void;
}) {
  const t = useT();
  return (
    <EmptyListState
      label={labelList.length > 0 ? labelList.join(" e ") : undefined}
      onClear={
        filtersActive ? (
          <Link to="/posts" search={{ vista }} onClick={onClearFilters} className={btnGhost}>
            {t("states.clearFilter")}
          </Link>
        ) : null
      }
    />
  );
}
