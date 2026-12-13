import { Link } from "@tanstack/react-router";

import { usePosts } from "@/lib/posts";
import { useT } from "@/i18n/react";

type Full = { slug: string; labels: Array<string> };

/** Under the outline: the neighbours in the list and the posts that share a label with this one. */
export function KeepReading({ post, prev, next }: { post: Full; prev?: string; next?: string }) {
  const t = useT();
  const { data: posts } = usePosts();
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const neighbours = [
    { kind: t("keepReading.next"), post: next ? bySlug.get(next) : undefined },
    { kind: t("keepReading.previous"), post: prev ? bySlug.get(prev) : undefined },
  ].flatMap((n) => (n.post ? [{ kind: n.kind, post: n.post }] : []));
  const shown = new Set([post.slug, ...neighbours.map((n) => n.post.slug)]);
  const related = posts.filter((p) => !shown.has(p.slug) && p.labels.some((l) => post.labels.includes(l))).slice(0, 3);
  if (neighbours.length === 0 && related.length === 0) {
    return null;
  }
  const row = "border-line hover:[@media(hover:hover)]:border-line-3 block rounded-lg border px-2.5 py-2";
  return (
    <nav aria-label={t("keepReading.title")} className="mt-[22px] flex flex-col gap-1.5">
      <div className="text-faint mb-0.5 text-[11px] tracking-[0.06em] uppercase">{t("keepReading.title")}</div>
      {neighbours.map(({ kind, post: p }) => (
        <Link key={p.slug} to="/posts/$slug" params={{ slug: p.slug }} className={row}>
          <span className="text-dim block text-[11px]">{kind}</span>
          <span className="line-clamp-2 text-xs font-semibold">{p.subject}</span>
        </Link>
      ))}
      {related.length > 0 ? <div className="text-faint mt-2 mb-0.5 text-[11px] tracking-[0.06em] uppercase">{t("keepReading.related")}</div> : null}
      {related.map((p) => (
        <Link key={p.slug} to="/posts/$slug" params={{ slug: p.slug }} className={row}>
          <span className="line-clamp-2 text-xs font-semibold">{p.subject}</span>
        </Link>
      ))}
    </nav>
  );
}
