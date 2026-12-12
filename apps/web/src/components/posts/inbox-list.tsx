import type { ReactNode, RefObject, TouchEvent } from "react";

import { InboxListItem } from "@/components/posts/inbox-list-item";
import type { Sort } from "@/components/posts/mobile-sheets";
import type { Vista } from "@/lib/library";
import type { InboxFiltro, InboxRowModel } from "@/lib/use-inbox-filters";

/** The scrolling list of posts: the pull-to-refresh touch handlers, the empty state, and one item per post. */
export function InboxList({
  listRef,
  touchHandlers,
  rows,
  selectedSlug,
  online,
  sort,
  groupOf,
  isStarred,
  isRead,
  filtro,
  vista,
  colorOf,
  onArchive,
  empty,
}: {
  listRef: RefObject<HTMLUListElement | null>;
  touchHandlers: {
    onTouchStart: (e: TouchEvent<HTMLUListElement>) => void;
    onTouchMove: (e: TouchEvent<HTMLUListElement>) => void;
    onTouchEnd: () => void;
  };
  rows: Array<InboxRowModel>;
  selectedSlug?: string;
  online: boolean;
  sort: Sort;
  groupOf: (day: string, slug: string) => string;
  isStarred: (slug: string) => boolean;
  isRead: (slug: string) => boolean;
  filtro: InboxFiltro;
  vista?: Vista;
  colorOf: (label: string) => string;
  onArchive: (slug: string) => void;
  /** Shown when there are no rows. */
  empty: ReactNode;
}) {
  // Phone day headings: a group starts where the day group changes (recent order, or offline).
  const groupHeading = (i: number): string | null => {
    const row = rows[i]!;
    if (!((sort === "recent" || !online) && (i === 0 || groupOf(row.original.date, row.id) !== groupOf(rows[i - 1]!.original.date, rows[i - 1]!.id)))) {
      return null;
    }
    return groupOf(row.original.date, row.id);
  };

  return (
    <ul
      ref={listRef}
      onTouchStart={touchHandlers.onTouchStart}
      onTouchMove={touchHandlers.onTouchMove}
      onTouchEnd={touchHandlers.onTouchEnd}
      className="border-line max-md:border-t min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
    >
      {rows.length === 0 ? <li>{empty}</li> : null}
      {rows.map((row, i) => (
        <li key={row.id}>
          <InboxListItem
            post={row.original}
            group={groupHeading(i)}
            read={isRead(row.original.slug)}
            starred={isStarred(row.original.slug)}
            selected={row.original.slug === selectedSlug}
            online={online}
            filtro={filtro}
            vista={vista}
            colorOf={colorOf}
            onArchive={onArchive}
          />
        </li>
      ))}
    </ul>
  );
}
