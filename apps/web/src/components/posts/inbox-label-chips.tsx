import { Link } from "@tanstack/react-router";

import { useT } from "@/i18n/react";
import type { InboxFiltro } from "@/lib/use-inbox-filters";
import { filterChip, filterRow } from "@/components/ui/filter-chip";
import { cn } from "@/lib/utils";

/** Desktop: one chip per label; a click adds or removes that label from the selection, "todos" clears them. */
export function InboxLabelChips({
  labels,
  labelList,
  filtro,
}: {
  /** Every label in use. */
  labels: Array<string>;
  /** The labels the list is filtered by. */
  labelList: Array<string>;
  filtro: InboxFiltro;
}) {
  const t = useT();
  return (
    <div className={cn(filterRow, "pb-3 md:py-2.5 max-md:hidden")}>
      <Link to="/posts" search={{ ...filtro, labels: undefined }} className={filterChip(labelList.length === 0, "hidden md:inline-flex")}>
        {t("inbox.all")}
      </Link>
      {labels.map((l) => {
        const on = labelList.includes(l);
        const next = on ? labelList.filter((x) => x !== l) : [...labelList, l];
        return (
          <Link key={l} to="/posts" search={{ ...filtro, labels: next.join(",") || undefined }} className={filterChip(on, "hidden md:inline-flex")}>
            {l}
          </Link>
        );
      })}
    </div>
  );
}
