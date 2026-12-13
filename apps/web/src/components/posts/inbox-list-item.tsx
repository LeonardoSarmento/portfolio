import { toggleStar } from "@/lib/list-state";
import type { Vista } from "@/lib/library";
import type { Post } from "@/lib/posts";
import type { InboxFiltro } from "@/lib/use-inbox-filters";
import { InboxRow } from "@/components/posts/inbox-row";
import { SwipeRow } from "@/components/posts/swipe-row";

/**
 * One post in the list. On a phone it is a swipeable row, under its day group when one starts here;
 * on a desktop it is the plain row, marked when it is the open post.
 */
export function InboxListItem({
  post,
  group,
  read,
  starred,
  selected,
  online,
  filtro,
  vista,
  colorOf,
  onArchive,
}: {
  post: Post;
  /** The day group heading shown above the row on a phone, or null when the row continues a group. */
  group: string | null;
  /** The post was opened before on this device. */
  read: boolean;
  starred: boolean;
  /** The post is the one open in the reading pane. */
  selected: boolean;
  online: boolean;
  filtro: InboxFiltro;
  vista?: Vista;
  colorOf: (label: string) => string;
  onArchive: (slug: string) => void;
}) {
  return (
    <>
      {group ? <div className="text-faint bg-background px-4 pt-2 pb-1 text-[11px] tracking-[0.06em] uppercase md:hidden">{group}</div> : null}
      <div className="md:hidden">
        <SwipeRow starred={starred} onStar={() => toggleStar(post.slug)} onArchive={() => onArchive(post.slug)} archived={vista === "arquivadas"}>
          <InboxRow
            post={post}
            selected={false}
            unread={!read}
            filtro={filtro}
            vista={vista}
            bottomNav
            offline={!online}
            saved={read}
            colorOf={colorOf}
          />
        </SwipeRow>
      </div>
      <div className="max-md:hidden">
        <InboxRow post={post} selected={selected} unread={!read} filtro={filtro} vista={vista} />
      </div>
    </>
  );
}
