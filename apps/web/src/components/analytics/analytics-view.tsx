import { Link, getRouteApi } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { useI18n, useT } from "@/i18n/react";
import type { TextKey, Translate } from "@/i18n/translate";
import { PageHeader } from "@/components/layout/page-header";
import { PathIcon } from "@/components/ui/path-icon";
import {
  duration,
  nf,
  parseDays,
  percent,
  seconds1,
  useOverview,
  useTitles,
} from "@/lib/analytics-admin";
import type { Days } from "@/lib/analytics-admin";

type Data = ReturnType<typeof useOverview>["data"];
type Stats = Data["posts"][number];

const route = getRouteApi("/_auth/analytics");
const card = "border-line bg-card rounded-2xl border";

/** The screens by their path, as the id of their name in the dictionary. */
const PAGE_IDS: Record<string, string> = { "/": "home", "/sobre": "about", "/posts": "posts", "/projetos": "projects", "/contato": "contact", "/curriculo": "resume", "/arquivo": "archive" };

/** A name from one of the dictionary's tables (screens, conversions, actions); the raw id when it has none. */
const named = (t: Translate, group: "pageNames" | "conversionNames" | "actionNames", id: string) => {
  const key = `analytics.${group}.${id}`;
  const text = t(key as TextKey);
  return text === key ? id : text;
};

/** "post:slug" / "project:slug" / "page:/path" as a name a person reads. */
function pageLabel(t: Translate, name: string, titles: ReturnType<typeof useTitles>) {
  const [kind, ...rest] = name.split(":");
  const target = rest.join(":");
  if (kind === "post") {return titles.posts?.get(target) ?? target;}
  if (kind === "project") {return titles.projects?.get(target) ?? target;}
  const id = PAGE_IDS[target];
  return id ? named(t, "pageNames", id) : target;
}

/** "14/11 a 13/12/2026": the days the numbers cover, from the series own first and last day. */
function rangeLabel(t: Translate, series: Array<{ day: string }>) {
  const first = series[0]?.day;
  const last = series.at(-1)?.day;
  if (!first || !last) {return "";}
  const dm = (day: string) => day.split("-").reverse().slice(0, 2).join("/");
  return t("analytics.rangeTo", dm(first), `${dm(last)}/${last.slice(0, 4)}`);
}

const TERMS = ["views", "visitor", "session", "read", "bounce", "lcp", "conversion", "excluded"] as const;

const ICONS = {
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  people: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  goal: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  pages: "M6 3h9l4 4v14H6zM14 3v5h5",
  door: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9",
} as const;

/** The author's numbers: how the posts, projects and screens are being read (ADR 0040). */
export function AnalyticsView() {
  const { t } = useI18n();
  const days = parseDays(route.useSearch().dias);
  const { data } = useOverview(days);
  const titles = useTitles();
  const empty = data.totals.views === 0;
  const { totals, previous, sessions } = data;
  const vs = t("analytics.vs", days);

  return (
    <div className="font-ui relative isolate min-h-full text-sm">
      <AmbientBackground />
      <PageHeader trail={[{ label: t("dashboard.title"), to: "/dashboard" }, { label: t("analytics.title") }]} meta={<span>{t("analytics.noCookies")}</span>} />
      <div className="flex max-w-[1360px] flex-col gap-10 px-5 py-8 md:px-12">
        <header className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1 basis-72">
            <h1 className="font-display m-0 mb-2 text-[32px] leading-tight font-extrabold">{t("analytics.title")}</h1>
            <p className="text-dim m-0 max-w-[62ch]">
              {t("analytics.intro")}<span className="text-soft">{rangeLabel(t, data.series)}</span>
            </p>
          </div>
          <RangeTabs days={days} />
        </header>

        {empty ? <Empty /> : null}

        <Section title={t("analytics.overview")} hint={t("analytics.overviewHint")}>
          <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi icon={ICONS.eye} name={t("analytics.kpiViews")} value={nf.format(totals.views)} test="views" delta={change(totals.views, previous.views)} vs={vs}
              hint={t("analytics.kpiViewsHint")} />
            <Kpi icon={ICONS.people} name={t("analytics.kpiVisitors")} value={nf.format(totals.visitors)} test="visitors" delta={change(totals.visitors, previous.visitors)} vs={vs}
              hint={t("analytics.kpiVisitorsHint")} />
            <Kpi icon={ICONS.clock} name={t("analytics.kpiTime")} value={duration(totals.avgSeconds)} test="time" delta={change(totals.avgSeconds, previous.avgSeconds)} vs={vs}
              hint={t("analytics.kpiTimeHint")} />
            <Kpi icon={ICONS.goal} name={t("analytics.kpiConversions")} value={nf.format(totals.conversions)} test="conversions" delta={change(totals.conversions, previous.conversions)} vs={vs}
              hint={t("analytics.kpiConversionsHint")} />
          </ul>
        </Section>

        <Section title={t("analytics.audience")} hint={t("analytics.audienceHint")}>
          <Series series={data.series} />
        </Section>

        <Section title={t("analytics.sessions")} hint={t("analytics.sessionsHint")}>
          <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4" aria-label={t("analytics.sessions")}>
            <Kpi small icon={ICONS.layers} name={t("analytics.sessionsKpi")} value={nf.format(sessions.total)} test="sessions" hint={t("analytics.sessionsKpiHint")} />
            <Kpi small icon={ICONS.pages} name={t("analytics.pagesPerSession")} value={sessions.avgPages === null ? "–" : String(sessions.avgPages).replace(".", ",")} test="pages-per-session" hint={t("analytics.pagesPerSessionHint")} />
            <Kpi small icon={ICONS.clock} name={t("analytics.sessionDuration")} value={duration(sessions.avgSeconds)} test="session-time" hint={t("analytics.sessionDurationHint")} />
            <Kpi small icon={ICONS.door} name={t("analytics.bounce")} value={sessions.bounceRate === null ? "–" : percent(sessions.bounceRate)} test="bounce" hint={t("analytics.bounceHint")} />
          </ul>
        </Section>

        <Section title={t("analytics.content")} hint={t("analytics.contentHint")}>
          <div className="grid gap-5 xl:grid-cols-2">
            <Table slug="posts" title={t("analytics.tablePosts")} rows={data.posts} name={(slug) => titles.posts?.get(slug) ?? slug} href={(slug) => ({ to: "/posts/$slug" as const, params: { slug } })} reading
              note={t("analytics.postsNote")} />
            <Table slug="projetos" title={t("analytics.tableProjects")} rows={data.projects} name={(slug) => titles.projects?.get(slug) ?? slug} href={(slug) => ({ to: "/projetos/$slug" as const, params: { slug } })} reading
              note={t("analytics.projectsNote")} />
          </div>
          <Table slug="telas" title={t("analytics.tableScreens")} rows={data.pages} name={(path) => (PAGE_IDS[path] ? named(t, "pageNames", PAGE_IDS[path]) : path)} lcp
            note={t("analytics.screensNote")} />
        </Section>

        <Section title={t("analytics.navigation")} hint={t("analytics.navigationHint")}>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <Ranking title={t("analytics.entries")} hint={t("analytics.entriesHint")} rows={data.entries.map((r) => ({ ...r, name: pageLabel(t, r.name, titles) }))} empty={t("analytics.noSessions")} />
            <Ranking title={t("analytics.exits")} hint={t("analytics.exitsHint")} rows={data.exits.map((r) => ({ ...r, name: pageLabel(t, r.name, titles) }))} empty={t("analytics.noSessions")} />
            <Ranking title={t("analytics.flows")} hint={t("analytics.flowsHint")} rows={data.flows.map((f) => ({ name: `${pageLabel(t, f.from, titles)} → ${pageLabel(t, f.to, titles)}`, count: f.count }))} empty={t("analytics.noFlows")} />
            <Ranking title={t("analytics.actions")} hint={t("analytics.actionsHint")} rows={data.actions.map((a) => ({ ...a, name: named(t, "actionNames", a.name) }))} empty={t("analytics.noActions")} />
          </div>
        </Section>

        <Section title={t("analytics.origin")} hint={t("analytics.originHint")}>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <Ranking title={t("analytics.referrers")} hint={t("analytics.referrersHint")} rows={data.referrers} empty={t("analytics.noReferrers")} />
            <Ranking title={t("analytics.outbound")} hint={t("analytics.outboundHint")} rows={data.outbound} empty={t("analytics.noOutbound")} />
            <Ranking title={t("analytics.conversionsTitle")} hint={t("analytics.conversionsRankHint")} rows={data.conversions.map((c) => ({ ...c, name: named(t, "conversionNames", c.name) }))} empty={t("analytics.noneYet")} />
            <Ranking title={t("analytics.devices")} hint={t("analytics.devicesHint")} rows={data.devices.map((d) => ({ ...d, name: d.name === "mobile" ? t("analytics.mobile") : t("analytics.desktop") }))} empty={t("analytics.noData")} />
          </div>
        </Section>

        <Glossary />
      </div>
    </div>
  );
}

/** Percent change against the period before; null when there is nothing to compare with. */
function change(now: number | null, before: number | null) {
  if (now === null || before === null || before === 0) {return null;}
  return Math.round(((now - before) / before) * 100);
}

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <div>
        <h2 className="font-display m-0 text-lg font-extrabold">{title}</h2>
        <p className="text-dim m-0 mt-0.5 max-w-[78ch] text-[13px]">{hint}</p>
      </div>
      {children}
    </section>
  );
}

function RangeTabs({ days }: { days: Days }) {
  const t = useT();
  return (
    <nav aria-label={t("analytics.period")} className="border-line-2 bg-card flex gap-0.5 rounded-xl border p-1">
      {([7, 30, 90] as const).map((n) => (
        <Link
          key={n}
          to="/analytics"
          search={n === 30 ? {} : { dias: n }}
          aria-current={days === n ? "page" : undefined}
          className={`inline-flex h-8 items-center rounded-lg px-3.5 text-[13px] ${days === n ? "bg-cta font-semibold text-white" : "text-dim hover:[@media(hover:hover)]:text-foreground"}`}
        >
          {t("analytics.daysTab", n)}
        </Link>
      ))}
    </nav>
  );
}

function Empty() {
  const t = useT();
  return (
    <div className={`${card} flex items-center gap-4 p-6`}>
      <span className="bg-line text-dim flex size-11 flex-none items-center justify-center rounded-xl"><PathIcon d={ICONS.eye} size={22} /></span>
      <div>
        <div className="font-semibold">{t("analytics.emptyTitle")}</div>
        <p className="text-dim m-0 mt-0.5 text-[13px]">{t("analytics.emptyText")}</p>
      </div>
    </div>
  );
}

function Delta({ value, vs }: { value: number | null; vs: string }) {
  const t = useT();
  if (value === null) {return <span className="text-faint text-xs" title={t("analytics.noComparisonTitle")}>{t("analytics.noComparison")}</span>;}
  const tone = value > 0 ? "text-emerald-400 bg-emerald-400/10" : value < 0 ? "text-red-400 bg-red-400/10" : "text-dim bg-line";
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${tone}`} title={`${value > 0 ? "+" : ""}${value}% ${vs}`}>
      {value > 0 ? "▲" : value < 0 ? "▼" : "●"} {Math.abs(value)}%
    </span>
  );
}

function Kpi({ icon, name, value, test, hint, delta, vs, small }: { icon: string; name: string; value: string; test: string; hint: string; delta?: number | null; vs?: string; small?: boolean }) {
  return (
    <li className={`${card} flex flex-col gap-3 ${small ? "p-4" : "p-5"}`}>
      <div className="flex items-center gap-2.5">
        <span className="bg-cta/15 text-signal-soft flex size-8 flex-none items-center justify-center rounded-lg"><PathIcon d={icon} size={17} strokeWidth={1.9} /></span>
        <span className="text-soft min-w-0 flex-1 text-[13px] font-semibold">{name}</span>
      </div>
      <div className="flex items-baseline gap-3">
        <b className={`font-display leading-none font-extrabold tabular-nums ${small ? "text-[26px]" : "text-[34px]"}`} data-testid={`total-${test}`}>{value}</b>
        {delta !== undefined && vs ? <Delta value={delta} vs={vs} /> : null}
      </div>
      <p className="text-dim m-0 text-xs leading-relaxed">{hint}</p>
    </li>
  );
}

/** Views per day as bars (the full bar) with the visitors inside it; a few day marks and a scale to read them by. */
function Series({ series }: { series: Data["series"] }) {
  const peak = Math.max(0, ...series.map((d) => d.views));
  const max = Math.max(1, peak);
  const dm = (day: string) => day.split("-").reverse().slice(0, 2).join("/");
  const { t } = useI18n();
  const marks = [0, Math.floor((series.length - 1) / 2), series.length - 1];
  return (
    <div className={`${card} p-5`}>
      <div className="text-dim mb-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
        <span className="flex items-center gap-1.5"><i className="bg-cta/35 inline-block size-2.5 rounded-sm" />{t("analytics.kpiViews")}</span>
        <span className="flex items-center gap-1.5"><i className="bg-cta inline-block size-2.5 rounded-sm" />{t("analytics.kpiVisitors")}</span>
        <span className="ml-auto">{t("analytics.peakPerDay", nf.format(peak))}</span>
      </div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
          {[0, 1, 2].map((i) => <span key={i} className="border-line-2 w-full border-t border-dashed" />)}
        </div>
        <div className="relative flex h-40 items-end gap-[3px]" data-testid="series">
          {series.map((d) => (
            <div
              key={d.day}
              className="group flex h-full min-w-0 flex-1 items-end"
              title={t("analytics.dayTitle", dm(d.day), d.views, d.visitors)}
            >
              {d.views ? (
                <div className="bg-cta/35 group-hover:bg-cta/55 relative flex w-full items-end rounded-t-sm" style={{ height: `${Math.max(5, (d.views / max) * 100)}%` }}>
                  <div className="bg-cta w-full rounded-t-sm" style={{ height: `${Math.max(12, (d.visitors / d.views) * 100)}%` }} />
                </div>
              ) : <div className="bg-line-2 h-px w-full" />}
            </div>
          ))}
        </div>
      </div>
      <div className="text-faint mt-2 flex justify-between text-[11px] tabular-nums" aria-hidden="true">
        {marks.map((i) => <span key={i}>{dm(series[i]!.day)}</span>)}
      </div>
      <ul className="sr-only">
        {series.map((d) => <li key={d.day}>{t("analytics.dayViews", d.day, d.views)}</li>)}
      </ul>
    </div>
  );
}

type Link_ = { to: "/posts/$slug" | "/projetos/$slug"; params: { slug: string } };

const lcpTone = (ms: number | null) => (ms === null ? "text-dim" : ms <= 2500 ? "text-emerald-400" : ms <= 4000 ? "text-amber-400" : "text-red-400");

function Table({ slug, title, rows, name, href, reading, lcp, note }: { slug: string; title: string; rows: Array<Stats>; name: (target: string) => string; href?: (target: string) => Link_; reading?: boolean; lcp?: boolean; note: string }) {
  const t = useT();
  const th = "px-2 py-2 text-right text-[11px] font-semibold tracking-[0.04em] uppercase";
  return (
    <section aria-label={title} className={`${card} overflow-hidden`}>
      <div className="flex items-baseline gap-2 px-5 pt-4 pb-1">
        <h3 className="m-0 text-[15px] font-semibold">{title}</h3>
        <span className="text-faint text-xs">{rows.length} {rows.length === 1 ? t("analytics.itemOne") : t("analytics.itemMany")}</span>
      </div>
      <p className="text-dim m-0 px-5 pb-3 text-xs leading-relaxed">{note}</p>
      {rows.length === 0 ? <p className="text-dim m-0 px-5 pb-5 text-[13px]">{t("analytics.nothingSeen")}</p> : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]" data-testid={`table-${slug}`}>
            <thead>
              <tr className="text-faint border-line border-y bg-white/[0.02]">
                <th className="px-5 py-2 text-left text-[11px] font-semibold tracking-[0.04em] uppercase">{t("analytics.colName")}</th>
                <th className={th} title={t("analytics.colViewsTip")}>{t("analytics.kpiViews")}</th>
                <th className={th} title={t("analytics.colVisitorsTip")}>{t("analytics.kpiVisitors")}</th>
                <th className={th} title={t("analytics.colTimeTip")}>{t("analytics.colTime")}</th>
                {reading ? <th className={th} title={t("analytics.colReadTip")}>{t("analytics.colRead")}</th> : null}
                {lcp ? <th className={th} title={t("analytics.colLoadedTip")}>{t("analytics.colLoaded")}</th> : null}
                <th className={`${th} pr-5`} title={t("analytics.colExitsTip")}>{t("analytics.colExits")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const link = href?.(row.target);
                return (
                  <tr key={row.target} className="border-line hover:[@media(hover:hover)]:bg-row-hover border-t">
                    <td className="max-w-[280px] truncate px-5 py-3 font-semibold" title={name(row.target)}>
                      {link ? <Link to={link.to} params={link.params} search={{}} className="hover:underline">{name(row.target)}</Link> : name(row.target)}
                    </td>
                    <td className="px-2 text-right tabular-nums">{nf.format(row.views)}</td>
                    <td className="px-2 text-right tabular-nums">{nf.format(row.visitors)}</td>
                    <td className="px-2 text-right tabular-nums">{duration(row.avgSeconds)}</td>
                    {reading ? (
                      <td className="px-2 text-right tabular-nums">
                        <span className="inline-flex items-center justify-end gap-2">
                          <span className="bg-line-2 hidden h-1.5 w-12 overflow-hidden rounded-full sm:block"><span className="bg-cta block h-full rounded-full" style={{ width: `${Math.round(row.readRate * 100)}%` }} /></span>
                          {percent(row.readRate)}
                        </span>
                      </td>
                    ) : null}
                    {lcp ? <td className={`px-2 text-right font-semibold tabular-nums ${lcpTone(row.lcp)}`}>{seconds1(row.lcp)}</td> : null}
                    <td className="px-2 pr-5 text-right tabular-nums">{nf.format(row.clicks)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Ranking({ title, hint, rows, empty }: { title: string; hint: string; rows: Array<{ name: string; count: number }>; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section aria-label={title} className={`${card} flex flex-col p-5`}>
      <h3 className="m-0 text-[15px] font-semibold">{title}</h3>
      <p className="text-dim m-0 mt-1 mb-4 text-xs leading-relaxed">{hint}</p>
      {rows.length === 0 ? <p className="text-faint m-0 mt-auto text-[13px]">{empty}</p> : (
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {rows.map((row, i) => (
            <li key={row.name} className="flex flex-col gap-1.5 text-[13px]">
              <span className="flex items-baseline gap-2">
                <span className="text-faint w-4 flex-none text-[11px] tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate" title={row.name}>{row.name}</span>
                <b className="tabular-nums">{nf.format(row.count)}</b>
              </span>
              <span className="bg-line-2 ml-6 h-1 rounded-full"><span className="bg-cta block h-full rounded-full" style={{ width: `${(row.count / max) * 100}%` }} /></span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Glossary() {
  const t = useT();
  return (
    <section aria-label={t("analytics.glossary")} className={`${card} p-6`}>
      <h2 className="font-display m-0 text-lg font-extrabold">{t("analytics.glossary")}</h2>
      <p className="text-dim m-0 mt-0.5 mb-5 text-[13px]">{t("analytics.glossaryText")}</p>
      <dl className="m-0 grid gap-x-8 gap-y-4 md:grid-cols-2">
        {TERMS.map((id) => (
          <div key={id}>
            <dt className="text-[13px] font-semibold">{t(`analytics.term_${id}`)}</dt>
            <dd className="text-dim m-0 mt-0.5 text-xs leading-relaxed">{t(`analytics.term_${id}_text`)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
