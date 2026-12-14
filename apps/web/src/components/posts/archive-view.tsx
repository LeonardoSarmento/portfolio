import { Link } from "@tanstack/react-router";
import { useT } from "@/i18n/react";
import type { Translate } from "@/i18n/translate";
import { agoWords } from "@/lib/archive";
import { useMemo } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { PageHeader } from "@/components/layout/page-header";
import { ago, groupArchive } from "@/lib/archive";
import type { ArchiveYear } from "@/lib/archive";
import { dayOf } from "@/lib/dates";
import { usePosts } from "@/lib/posts";

// Month names are written out (in the dictionaries), not asked of `Intl`: the server (a Worker) and the browser must print the very same words, or the page does not hydrate.
/** "this year", "last year", "3 years ago": how far a year is from now. */
const yearAgo = (year: number, nowKey: string, t: Translate) => {
  const diff = Number(nowKey.slice(0, 4)) - year;
  return diff <= 0 ? t("archive.thisYear") : diff === 1 ? t("archive.lastYear") : t("archive.nYearsAgo", diff);
};

/** A point on the line: a dot centred on the line, which runs down the left edge of the list. */
const dot = "bg-background border-line-3 absolute top-1.5 -left-[38px] size-2.5 rounded-full border-2";

/**
 * The archive as a time capsule: a line that runs from today back to the first post, with every year and month
 * on it, the stretches with nothing published marked as such, and how long ago each period was. Newest on top.
 */
export function ArchiveView() {
  const t = useT();
  const words = agoWords(t);
  const monthName = (month: number) => t("archive.monthFull", month);
  const short = (month: number) => t("archive.monthShort", month);
  const longDate = (day: string) => t("archive.longDate", Number(day.slice(8, 10)), monthName(Number(day.slice(5, 7))), day.slice(0, 4));
  const { data: posts } = usePosts();
  const years = useMemo(() => groupArchive(posts), [posts]);
  const nowKey = dayOf(new Date()).slice(0, 7);
  const total = years.reduce((sum, year) => sum + year.count, 0);
  const all = years.flatMap((year) => year.months);
  const first = all.at(-1)?.posts.at(-1);
  const newest = all[0];
  const since = all.at(-1);

  return (
    <main className="font-ui relative isolate min-h-full text-sm">
      <AmbientBackground />
      <PageHeader trail={[{ label: t("nav.posts"), to: "/posts" }, { label: t("archive.title") }]} meta={total > 0 && since ? <span>{t("archive.since", total, short(since.month), since.key.slice(0, 4))}</span> : null} />
      <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-8 px-5 py-8 md:px-12">
        <header>
          <h1 className="font-display m-0 mb-2 text-[32px] leading-tight font-extrabold">{t("archive.title")}</h1>
          <p className="text-dim m-0 max-w-[70ch]">{t("archive.intro")}</p>
        </header>

        {years.length === 0 ? (
          <p className="border-line bg-card text-dim m-0 rounded-2xl border p-6" data-testid="archive-empty">{t("archive.empty")}</p>
        ) : (
          <>
            <TimelineMap years={years} nowKey={nowKey} />

            <ol className="border-line-2 relative m-0 ml-3 flex list-none flex-col gap-8 border-l p-0 pl-8" data-testid="timeline">
              <li className="relative">
                <span className={`${dot} bg-cta border-cta`} aria-hidden="true" />
                <div className="font-display text-base font-extrabold">{t("archive.today")}</div>
                <div className="text-dim text-[13px]">
                  {longDate(dayOf(new Date()))}
                  {newest ? t("archive.lastPost", ago(newest.key, nowKey, words)) : ""}
                </div>
              </li>

              {years.map(({ year, count, months }) => (
                <li key={year} id={`ano-${year}`} className="relative scroll-mt-4" data-testid="archive-year">
                  <span className={`${dot} bg-cta border-cta top-3.5`} aria-hidden="true" />
                  <div className="bg-background/85 sticky top-0 z-10 -ml-1 flex items-baseline gap-3 py-2.5 pl-1 backdrop-blur">
                    <h2 className="font-display m-0 text-3xl leading-none font-extrabold tabular-nums">{year}</h2>
                    <span className="text-dim text-[13px]">{t("archive.count", count)} · {yearAgo(year, nowKey, t)}</span>
                  </div>
                  <ol className="m-0 mt-3 flex list-none flex-col gap-7 p-0">
                    {months.map((month) => (
                      <li key={month.key} id={`mes-${month.key}`} data-testid="archive-month" data-month={month.key} className="relative scroll-mt-16">
                        {month.quiet > 0 ? (
                          <div className="text-faint relative mb-6 text-xs italic" data-testid="archive-quiet">
                            <span className="border-line-3 bg-background absolute top-1 -left-[38px] size-2.5 rounded-full border border-dashed" aria-hidden="true" />
                            {t("archive.quiet", month.quiet)}
                          </div>
                        ) : null}
                        <span className={dot} aria-hidden="true" />
                        <h3 className="m-0 mb-2.5 flex flex-wrap items-baseline gap-x-2.5 text-[15px] font-semibold capitalize">
                          {monthName(month.month)}
                          <span className="text-dim text-xs font-normal normal-case">{t("archive.count", month.posts.length)} · {ago(month.key, nowKey, words)}</span>
                        </h3>
                        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-2 2xl:grid-cols-3">
                          {month.posts.map((post) => (
                            <li key={post.slug} className="timeline-item min-w-0">
                              <Link to="/posts/$slug" params={{ slug: post.slug }} search={{}} className="border-line bg-card/70 hover:[@media(hover:hover)]:border-line-3 flex h-full gap-4 rounded-2xl border px-5 py-4 transition-colors">
                                <span className="text-dim w-9 flex-none pt-0.5 text-center leading-none">
                                  <b className="font-display text-foreground block text-xl font-extrabold tabular-nums">{Number(post.date.slice(8, 10))}</b>
                                  <span className="text-[11px]">{short(month.month)}</span>
                                </span>
                                <span className="flex min-w-0 flex-1 flex-col gap-1">
                                  <b className="font-display text-[15px] leading-snug font-extrabold">{post.subject}</b>
                                  {post.preview ? <span className="text-dim line-clamp-2 text-[13px] leading-relaxed">{post.preview}</span> : null}
                                  {post.labels.length > 0 ? (
                                    <span className="mt-1 flex flex-wrap gap-1.5">
                                      {post.labels.map((label) => <span key={label} className="border-line text-dim rounded-full border px-2 py-px text-[11px]">#{label}</span>)}
                                    </span>
                                  ) : null}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ol>
                </li>
              ))}

              {first ? (
                <li className="relative" data-testid="timeline-start">
                  <span className={`${dot} bg-cta border-cta`} aria-hidden="true" />
                  <div className="font-display text-base font-extrabold">{t("archive.beginning")}</div>
                  <div className="text-dim text-[13px] leading-relaxed">
                    {t("archive.started", ago(first.date.slice(0, 7), nowKey, words))}{" "}
                    <Link to="/posts/$slug" params={{ slug: first.slug }} search={{}} className="text-foreground font-semibold hover:underline">{first.subject}</Link>.
                  </div>
                </li>
              ) : null}
            </ol>
          </>
        )}
      </div>
    </main>
  );
}


/** How strong a month is drawn: none, then four steps by how many posts it has. */
const shade = (count: number) => (count === 0 ? "bg-line/40 text-faint" : count === 1 ? "bg-cta/25 text-foreground" : count <= 3 ? "bg-cta/45 text-foreground" : count <= 6 ? "bg-cta/70 text-white" : "bg-cta text-white");

/**
 * The whole blog on one glance: a row per year, twelve cells per row, each as strong as the month has posts. Years with
 * nothing are there too (the gaps are part of the story). A month with posts jumps to its place on the line below.
 */
function TimelineMap({ years, nowKey }: { years: Array<ArchiveYear>; nowKey: string }) {
  const t = useT();
  const FULL = Array.from({ length: 12 }, (_, i) => t("archive.monthFull", i + 1));
  const INITIALS = Array.from({ length: 12 }, (_, i) => t("archive.initial", i + 1));
  const newest = years[0]!.year;
  const oldest = years.at(-1)!.year;
  const byYear = new Map(years.map((y) => [y.year, new Map(y.months.map((m) => [m.month, m.posts.length]))]));
  const rows = Array.from({ length: newest - oldest + 1 }, (_, i) => newest - i);
  return (
    <nav aria-label={t("archive.map")} data-testid="timeline-map" className="border-line bg-card/70 rounded-2xl border p-4 md:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-faint m-0 text-[11px] font-semibold tracking-[0.08em] uppercase">{t("archive.glance")}</h2>
        <span className="text-dim flex items-center gap-1.5 text-[11px]" aria-hidden="true">
          {t("archive.less")} <i className="bg-line/40 size-3 rounded-sm" /><i className="bg-cta/25 size-3 rounded-sm" /><i className="bg-cta/45 size-3 rounded-sm" /><i className="bg-cta/70 size-3 rounded-sm" /><i className="bg-cta size-3 rounded-sm" /> {t("archive.morePosts")}
        </span>
      </div>
      <div className="grid grid-cols-[3.75rem_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5 md:grid-cols-[2.75rem_minmax(0,1fr)_auto] md:gap-x-3">
        <span />
        <div className="grid grid-cols-12 gap-1" aria-hidden="true">
          {INITIALS.map((initial, i) => <span key={FULL[i]} className="text-faint text-center text-[10px]">{initial}</span>)}
        </div>
        <span className="hidden md:block" />
        {rows.map((year) => {
          const months = byYear.get(year);
          const count = months ? [...months.values()].reduce((sum, n) => sum + n, 0) : 0;
          return (
            <div key={year} className="contents" data-testid="timeline-map-year">
              <span className={`font-display text-sm font-extrabold tabular-nums ${count === 0 ? "text-faint" : ""}`}>
                {year}
                {/* On a phone the year's total sits under it, so the twelve cells keep the whole row. */}
                <span className="text-dim block text-[10px] leading-tight font-normal whitespace-nowrap md:hidden">{count === 0 ? t("archive.noPosts") : t("archive.count", count)}</span>
              </span>
              <div className="grid grid-cols-12 gap-1">
                {FULL.map((name, i) => {
                  const n = months?.get(i + 1) ?? 0;
                  const key = `${year}-${String(i + 1).padStart(2, "0")}`;
                  const cell = `flex h-8 min-w-0 items-center justify-center overflow-hidden rounded-md ${n > 99 ? "text-[8px] tracking-tighter" : n >= 10 ? "text-[10px] tracking-tighter" : "text-[11px]"} font-semibold tabular-nums ${shade(n)} ${key === nowKey ? "ring-1 ring-signal/70" : ""}`;
                  return n > 0 ? (
                    <a key={key} href={`#mes-${key}`} title={t("archive.monthYearCount", name, year, n)} aria-label={t("archive.monthYearCount", name, year, n)} className={`${cell} hover:[@media(hover:hover)]:brightness-125`}>{n > 99 ? "99+" : n}</a>
                  ) : (
                    <span key={key} aria-hidden="true" className={cell} title={t("archive.monthYearNone", name, year)} />
                  );
                })}
              </div>
              <span className="text-dim hidden min-w-16 text-right text-xs whitespace-nowrap md:block">{count === 0 ? t("archive.noPosts") : t("archive.count", count)}</span>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
