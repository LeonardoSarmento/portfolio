import { Image } from "@portfolio/ui/components/image";
import { InstagramLogoIcon, PlayIcon } from "@phosphor-icons/react";
import { useT } from "@/i18n/react";
import { useQuery } from "@tanstack/react-query";

import { ABOUT } from "@/lib/about";
import { useTRPC } from "@/utils/trpc";

/**
 * The latest Instagram posts, from the server's cache (it never calls Instagram from the browser).
 * Shows nothing while loading and when there is no feed, so an unconfigured token leaves no hole.
 */
export function InstagramFeed() {
  const t = useT();
  const trpc = useTRPC();
  const query = useQuery({ ...trpc.instagram.feed.queryOptions(), staleTime: 5 * 60_000 });
  const posts = (query.data ?? []).slice(0, 6);
  if (query.isPending) {
    // The tiles' place is held while the cache answers, so the card does not appear as an empty box.
    return (
      <section data-testid="instagram-feed-loading" aria-label={t("contact.instagramLoading")} className="@container border-line bg-card overflow-hidden rounded-[16px] border">
        <div className="px-5 pt-4 pb-3"><h2 className="text-faint m-0 text-[11px] font-semibold tracking-[0.08em] uppercase">{t("contact.instagramLatest")}</h2></div>
        <div className="grid grid-cols-3 gap-1 p-1 pt-0 @xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="bg-field-2 aspect-square animate-pulse rounded-[10px]" />)}
        </div>
      </section>
    );
  }
  if (posts.length === 0) {
    return null;
  }
  return (
    <section data-testid="instagram-feed" aria-label={t("contact.instagramLatest")} className="@container border-line bg-card overflow-hidden rounded-[16px] border">
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h2 className="text-faint m-0 text-[11px] font-semibold tracking-[0.08em] uppercase">{t("contact.instagramLatest")}</h2>
        {ABOUT.links.instagram ? (
          <a href={ABOUT.links.instagram} target="_blank" rel="noopener noreferrer" className="text-signal-soft hover:text-foreground inline-flex items-center gap-1.5 text-xs transition-colors">
            <InstagramLogoIcon size={14} aria-hidden="true" />
            {t("contact.viewProfile")}
          </a>
        ) : null}
      </div>
      <ul className="m-0 grid list-none grid-cols-3 gap-1 p-1 pt-0 @xl:grid-cols-6">
        {posts.map((post) => (
          <li key={post.id} className="bg-field-2 relative aspect-square overflow-hidden rounded-[10px]">
            <a href={post.permalink} target="_blank" rel="noopener noreferrer" data-press aria-label={post.caption.slice(0, 80) || t("contact.viewPost")} className="focus-visible:ring-signal block size-full outline-none focus-visible:ring-2">
              <Image src={post.imageUrl} alt={post.caption.slice(0, 120)} loading="lazy" referrerPolicy="no-referrer" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} className="size-full object-cover transition-transform duration-200 hover:[@media(hover:hover)]:scale-[1.04]" />
              {post.isVideo ? <PlayIcon weight="fill" size={16} aria-hidden="true" className="absolute top-2 right-2 text-white drop-shadow" /> : null}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
