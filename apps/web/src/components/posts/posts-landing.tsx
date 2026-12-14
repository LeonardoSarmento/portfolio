import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { Intro, landingHeading, landingWrap } from "@/components/ui/landing-parts";
import { PostCard } from "@/components/posts/post-card";
import { usePosts } from "@/lib/posts";
import { openSearch } from "@/lib/search-panel";
import { useT } from "@/i18n/react";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Posts: nothing open yet. A front page for the blog: the newest, the topics, the months, and a way to search. */
export function PostsLanding() {
  const t = useT();
  const { data: posts } = usePosts();
  const featured = posts.slice(0, 3);
  const topics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      for (const label of post.labels) {
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [posts]);
  const months = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      const key = post.date.slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(key)) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return [...counts].sort((a, b) => b[0].localeCompare(a[0]));
  }, [posts]);

  return (
    <div data-testid="empty-reading" className={landingWrap}>
      <Intro title={posts.length > 0 ? t("landing.intro", posts.length) : t("landing.introEmpty")} />
      {posts.length > 0 ? (
        <>
          <div className="text-dim flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
            <span>{t("landing.latest")} <b className="text-soft">{posts[0]!.subject}</b></span>
            <Link to="/posts/$slug" params={{ slug: posts[0]!.slug }} className="bg-cta inline-flex h-9 items-center rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">{t("landing.readLatest")}</Link>
          </div>
          <button type="button" onClick={() => openSearch()} className="border-line-2 bg-card text-dim flex h-11 items-center gap-2.5 rounded-xl border px-4 text-left text-[14px] hover:[@media(hover:hover)]:border-line-3">
            <MagnifyingGlassIcon size={16} aria-hidden="true" />
            <span className="flex-1">{t("landing.searchAll")}</span>
            <kbd className="border-line-3 rounded-sm border px-1.5 py-px text-[11px]">Ctrl K</kbd>
          </button>
          <section aria-label={t("landing.start")}>
            <h2 className={landingHeading}>{t("landing.startHeading")}</h2>
            <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-3">
              {featured.map((post) => <PostCard key={post.slug} post={post} />)}
            </div>
          </section>
          {topics.length > 0 ? (
            <section aria-label={t("nav.topics")}>
              <h2 className={landingHeading}>{t("nav.topics")}</h2>
              <div className="flex flex-wrap gap-2">
                {topics.map(([label, count]) => (
                  <Link key={label} to="/posts" search={{ labels: label }} className="border-line-2 text-soft hover:[@media(hover:hover)]:border-line-3 rounded-full border px-3 py-1 text-[13px]">
                    #{label} <span className="text-dim tabular-nums">{count}</span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          {months.length > 0 ? (
            <section aria-label={t("landing.archiveByMonth")}>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-faint m-0 text-[11px] font-semibold tracking-[0.08em] uppercase">{t("nav.archive")}</h2>
                <Link to="/arquivo" className="text-signal-soft text-xs hover:underline">{t("landing.seeAll")}</Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {months.map(([key, count]) => {
                  const [year, month] = key.split("-").map(Number) as [number, number];
                  const last = new Date(year, month, 0).getDate();
                  return (
                    <Link key={key} to="/posts" search={{ de: `${key}-01`, ate: `${key}-${String(last).padStart(2, "0")}` }} className="border-line-2 text-soft hover:[@media(hover:hover)]:border-line-3 rounded-lg border px-3 py-1.5 text-[13px]">
                      {MONTHS[month - 1]} {year} <span className="text-dim tabular-nums">{count}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
