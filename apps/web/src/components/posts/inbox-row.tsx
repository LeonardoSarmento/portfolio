import { CoverImage } from "@/components/ui/cover-image";
import { Link } from "@tanstack/react-router";

import { PathIcon } from "@/components/ui/path-icon";
import { mockCoverText } from "@/lib/mock";
import type { Vista } from "@/lib/library";
import type { ListSearch, Post } from "@/lib/posts";
import { cn } from "@/lib/utils";
import { useDates, useT } from "@/i18n/react";

const chip = "border-line-3 text-soft rounded-full border px-2 py-px text-[11px] whitespace-nowrap";

/** One row of the list (design 01 / 07): sender and date, subject, preview, labels and attachments. */
export function InboxRow({
  post,
  selected,
  unread,
  filtro,
  bottomNav,
  offline,
  saved,
  colorOf,
  vista,
}: {
  post: Post;
  vista?: Vista;
  selected: boolean;
  unread: boolean;
  /** The list's filters, kept when a post is opened, so the list stays filtered beside it. */
  filtro?: ListSearch;
  bottomNav?: boolean;
  offline?: boolean;
  saved?: boolean;
  /** The dot colour of a label, the same one the sidebar gives it. */
  colorOf?: (label: string) => string;
}) {
  const t = useT();
  const { shortDay } = useDates();
  return (
    <Link
      to="/posts/$slug"
      params={{ slug: post.slug }}
      search={{ ...filtro, vista }}
      aria-current={selected ? "page" : undefined}
      data-unread={unread || undefined}
      className={cn(
        "border-line flex gap-3 px-4 py-4 max-md:border-b-0 md:border-b md:py-3.5",
        offline && !saved && "opacity-55",
        selected ? "bg-selected border-l-signal border-l-[3px]" : "hover:[@media(hover:hover)]:bg-row-hover",
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="flex items-center gap-2">
        {unread ? <span role="img" aria-label={t("inbox.unreadDot")} className="bg-signal size-2 shrink-0 rounded-full" /> : null}
        <b className="min-w-0 flex-1 truncate font-semibold">{post.from}</b>
        <span className="text-dim shrink-0 text-xs whitespace-nowrap tabular-nums">{shortDay(post.date)}</span>
      </div>
      <div className="min-w-0 truncate font-semibold">{post.subject}</div>
      <div className={cn("text-dim line-clamp-2 leading-normal [overflow-wrap:anywhere]", bottomNav ? "text-[13px]" : "text-xs")}>{post.preview}</div>
      {offline ? (
        <div className="text-dim mt-0.5 flex items-center gap-1.5 text-xs md:hidden">
          <span className={cn("size-1.5 rounded-full", saved ? "bg-signal" : "bg-faint")} />
          {saved ? t("inbox.saved") : t("inbox.notDownloaded")}
          {saved ? null : <span className="text-faint">· {t("inbox.needsConnection")}</span>}
        </div>
      ) : null}
      {post.labels.length > 0 || post.attachments > 0 ? (
        <div className="mt-0.5 flex items-center gap-1.5 md:flex">
          {post.labels.slice(0, 3).map((l) => (
            <span key={l} className={`${chip} hidden md:inline`}>
              {l}
            </span>
          ))}
          {/* Phone (board 07): a coloured dot and the label, no frame. */}
          {post.labels.slice(0, 2).map((l) => (
            <span key={`dot-${l}`} className="text-dim inline-flex items-center gap-[5px] text-xs md:hidden">
              <span className="size-1.5 flex-none rounded-full" style={{ background: colorOf?.(l) ?? "#737373" }} />
              {l}
            </span>
          ))}
          {post.attachments > 0 ? (
            <span
              data-testid="row-attachments"
              role="img"
              aria-label={t("inbox.attachments", post.attachments)}
              className="text-dim ml-auto inline-flex items-center gap-1 text-xs tabular-nums"
            >
              <PathIcon d="M21 12.5l-8.5 8.5a5 5 0 01-7-7l9-9a3.5 3.5 0 015 5l-9 9a2 2 0 01-3-3l8-8" size={13} strokeWidth={2} />
              {post.attachments}
            </span>
          ) : null}
        </div>
      ) : null}
      </div>
      {/* Phone (board 07): a small cover on the right of each item: the post's own, or the gradient without one. */}
      {post.cover ? (
        <CoverImage
          sizes="56px"
          src={post.cover}
          alt=""
          data-testid="row-cover"
          loading="lazy"
          className="border-line size-14 flex-none rounded-lg border object-cover md:hidden"
        />
      ) : (
        <div
          aria-hidden="true"
          className="font-display border-line relative flex size-14 flex-none items-end overflow-hidden rounded-lg border bg-[linear-gradient(135deg,#14532d_0%,#0a2e18_45%,#0a0a0a_100%)] p-1 text-[15px] leading-none font-extrabold text-white/90 md:hidden"
        >
          <span className="truncate">{mockCoverText(post.subject)}</span>
        </div>
      )}
    </Link>
  );
}
