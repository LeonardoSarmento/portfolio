import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { PageHeader } from "@/components/layout/page-header";
import { ICON, PathIcon } from "@/components/ui/path-icon";
import { nf } from "@/lib/analytics-admin";
import { SITE_TZ } from "@/lib/dates";
import { useDates, useI18n, useT } from "@/i18n/react";
import { createTranslate } from "@/i18n/translate";
import { INBOX_LIMIT, useInbox, useUnreadCount } from "@/lib/messages-admin";
import { ADMIN_LIST_LIMIT, useAdminPosts } from "@/lib/posts-admin";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/_auth/dashboard")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("dashboard.title") }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(context.trpc.post.adminList.queryOptions({ limit: ADMIN_LIST_LIMIT })),
      context.queryClient.ensureQueryData(context.trpc.message.unreadCount.queryOptions()),
      context.queryClient.ensureQueryData(context.trpc.message.list.queryOptions({ limit: INBOX_LIMIT })),
    ]),
  component: Dashboard,
});

const panel = "border-line bg-card rounded-2xl border";
const eyebrow = "text-faint text-[11px] font-semibold tracking-[0.08em] uppercase";

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join("") || "•";
const plural = (n: number, one: string, many: string) => `${nf.format(n)} ${n === 1 ? one : many}`;

// The author's start page: what is waiting (drafts, unread messages), how the site is doing this week, and the way to
// write. Only the signed-in author gets here (the route is behind the login). The posts and messages come from the same
// queries as their own screens; the week's visits are a bonus: if the analytics cannot be read the page still opens.
function Dashboard() {
  const { t, locale } = useI18n(); const { whenShort } = useDates();
  const { session } = Route.useRouteContext();
  const { data } = useAdminPosts();
  const { data: unread } = useUnreadCount();
  const { data: inbox } = useInbox();
  const week = useWeek();

  const drafts = data.items.filter((post) => post.status !== "published").length;
  const published = data.items.length - drafts;
  const recentMessages = inbox.items.slice(0, 4);
  const recentPosts = [...data.items].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 4);
  const name = session.data?.user.name?.split(" ")[0] ?? "";
  const today = new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", timeZone: SITE_TZ });
  const titleOf = new Map(data.items.map((post) => [post.slug, post.subject]));

  const waiting = [drafts > 0 ? plural(drafts, t("dashboard.draftWaitingOne"), t("dashboard.draftWaitingMany")) : null, unread > 0 ? plural(unread, t("dashboard.newMessageOne"), t("dashboard.newMessageMany")) : null].filter(Boolean);

  return (
    <div className="font-ui relative isolate min-h-full text-sm">
      <AmbientBackground />
      <PageHeader
        trail={[{ label: t("dashboard.title") }]}
        meta={<span>{unread} {unread === 1 ? t("dashboard.unreadOne") : t("dashboard.unreadMany")} · {drafts} {drafts === 1 ? t("dashboard.draftOne") : t("dashboard.draftMany")}</span>}
      />
      <div className="flex max-w-[1360px] flex-col gap-8 px-5 py-8 md:px-12">
        <header>
          <p className="text-dim m-0 mb-1 text-[13px] first-letter:uppercase">{today}</p>
          <h1 className="font-display m-0 mb-2 text-[32px] leading-tight font-extrabold">{name ? t("dashboard.helloName", name) : t("dashboard.hello")}</h1>
          <p className="text-dim m-0 max-w-[70ch]">
            {waiting.length > 0 ? <>{t("dashboard.todayPre")}<span className="text-foreground font-semibold">{waiting.join(t("dashboard.and"))}</span>{t("dashboard.todayPost")}</> : t("dashboard.allCaughtUp")}
            {t("dashboard.onlyYou")}
          </p>
        </header>

        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
          <Stat to="/rascunhos" icon={ICON.write} name={t("dashboard.statDrafts")} value={String(drafts)} test="count-drafts" hint={drafts === 0 ? t("dashboard.noneOpen") : t("dashboard.toFinish")} cta={t("dashboard.resume")} />
          <Stat to="/rascunhos" icon={ICON.posts} name={t("dashboard.statPublished")} value={String(published)} test="count-published" hint={t("dashboard.live")} cta={t("dashboard.viewPosts")} />
          <Stat to="/mensagens" icon={ICON.contact} name={t("dashboard.statMessages")} value={String(unread)} test="count-unread" hint={unread === 1 ? t("dashboard.notReadOne") : t("dashboard.notReadMany")} cta={t("dashboard.openInbox")} alert={unread > 0} />
          <Visits query={week} />
        </ul>

        <div className="flex flex-wrap gap-3">
          <Link to="/escrever" data-press className="bg-cta inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">
            <PathIcon d={ICON.write} size={16} strokeWidth={1.9} />{t("dashboard.writePost")}
          </Link>
          <Link to="/mensagens" className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-[13px]">{t("dashboard.viewMessages")}</Link>
          <Link to="/analytics" className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-[13px]">{t("dashboard.analytics")}</Link>
          <Link to="/configuracoes" className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-[13px]">{t("dashboard.settings")}</Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <Week query={week} titleOf={titleOf} />
          <div className="flex flex-col gap-5">
            <Card title={t("dashboard.recentMessages")} to="/mensagens" all={t("dashboard.seeAllMessages")}>
              {recentMessages.length === 0 ? (
                <Empty icon={ICON.contact}>{t("dashboard.noMessages")}</Empty>
              ) : (
                <ul className="m-0 list-none p-0">
                  {recentMessages.map((message) => (
                    <li key={message.id} className="border-line border-t">
                      <Link to="/mensagens/$id" params={{ id: message.id }} className="hover:[@media(hover:hover)]:bg-row-hover flex items-center gap-3 px-5 py-3">
                        <span className="bg-line font-display relative flex size-9 flex-none items-center justify-center rounded-full text-xs font-extrabold">
                          {initials(message.name)}
                          {message.readAt ? null : <i className="bg-cta border-card absolute -top-0.5 -right-0.5 size-3 rounded-full border-2" aria-label={t("dashboard.unreadDot")} />}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="flex items-baseline gap-2"><b className={`min-w-0 flex-1 truncate ${message.readAt ? "font-normal" : "font-semibold"}`}>{message.name}</b><span className="text-dim text-xs">{whenShort(message.createdAt)}</span></span>
                          <span className="text-dim truncate text-[13px]">{message.subject}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title={t("dashboard.lastEdited")} to="/rascunhos" all={t("dashboard.seeAllPosts")}>
              {recentPosts.length === 0 ? (
                <Empty icon={ICON.write}>{t("dashboard.noPosts")}</Empty>
              ) : (
                <ul className="m-0 list-none p-0">
                  {recentPosts.map((post) => (
                    <li key={post.id} className="border-line border-t">
                      <Link to="/escrever/$id" params={{ id: post.id }} className="hover:[@media(hover:hover)]:bg-row-hover flex flex-col gap-1 px-5 py-3">
                        <span className="flex items-center gap-2">
                          <b className="min-w-0 flex-1 truncate font-semibold">{post.subject}</b>
                          <span className={`rounded-full px-2 py-px text-[11px] font-semibold ${post.status === "published" ? "bg-emerald-400/10 text-emerald-400" : "bg-amber-400/10 text-amber-400"}`}>{post.status === "published" ? t("dashboard.published") : t("dashboard.draft")}</span>
                        </span>
                        <span className="text-dim text-xs">{t("dashboard.edited", whenShort(post.updatedAt))}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

type To = "/rascunhos" | "/mensagens";

function Stat({ to, icon, name, value, test, hint, cta, alert }: { to: To; icon: string; name: string; value: string; test: string; hint: string; cta: string; alert?: boolean }) {
  return (
    <li>
      <Link to={to} className={`${panel} group hover:[@media(hover:hover)]:border-line-3 flex h-full flex-col gap-3 p-5 transition-colors active:scale-[0.99]`}>
        <div className="flex items-center gap-2.5">
          <span className={`flex size-9 flex-none items-center justify-center rounded-xl ${alert ? "bg-cta text-white" : "bg-cta/15 text-signal-soft"}`}><PathIcon d={icon} size={18} strokeWidth={1.9} /></span>
          <span className="text-soft min-w-0 flex-1 text-[13px] font-semibold">{name}</span>
          <span aria-hidden="true" className="text-faint translate-x-0 text-sm transition-transform group-hover:translate-x-0.5">→</span>
        </div>
        <div className="flex items-baseline gap-2">
          <b className="font-display text-[38px] leading-none font-extrabold tabular-nums" data-testid={test}>{value}</b>
          <span className="text-dim text-[13px]">{hint}</span>
        </div>
        <span className="text-signal-soft text-xs font-semibold">{cta}</span>
      </Link>
    </li>
  );
}

/** The last 7 days of analytics. Never throws into the page: a failure is a state the cards draw. */
function useWeek() {
  const trpc = useTRPC();
  return useQuery({ ...trpc.analytics.overview.queryOptions({ days: 7 }), retry: false, meta: { silent: true } });
}
type WeekQuery = ReturnType<typeof useWeek>;

const delta = (now: number, before: number) => (before === 0 ? null : Math.round(((now - before) / before) * 100));

function Visits({ query }: { query: WeekQuery }) {
  const t = useT();
  const data = query.data;
  const change = data ? delta(data.totals.views, data.previous.views) : null;
  const max = Math.max(1, ...(data?.series.map((d) => d.views) ?? [1]));
  return (
    <li>
      <Link to="/analytics" className={`${panel} group hover:[@media(hover:hover)]:border-line-3 flex h-full flex-col gap-3 p-5 transition-colors active:scale-[0.99]`}>
        <div className="flex items-center gap-2.5">
          <span className="bg-cta/15 text-signal-soft flex size-9 flex-none items-center justify-center rounded-xl"><PathIcon d={ICON.chart} size={18} strokeWidth={1.9} /></span>
          <span className="text-soft min-w-0 flex-1 text-[13px] font-semibold">{t("dashboard.visits7")}</span>
          <span aria-hidden="true" className="text-faint text-sm transition-transform group-hover:translate-x-0.5">→</span>
        </div>
        {query.isPending ? (
          <div className="bg-muted h-10 w-24 animate-pulse rounded-md" />
        ) : data ? (
          <>
            <div className="flex items-end justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <b className="font-display text-[38px] leading-none font-extrabold tabular-nums" data-testid="count-visits">{nf.format(data.totals.views)}</b>
                {change === null ? <span className="text-dim text-[13px]">{t("dashboard.viewsWord")}</span> : (
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${change >= 0 ? "bg-emerald-400/10 text-emerald-400" : "bg-red-400/10 text-red-400"}`}>{change >= 0 ? "▲" : "▼"} {Math.abs(change)}%</span>
                )}
              </div>
              <div className="flex h-9 w-20 items-end gap-0.5" aria-hidden="true">
                {data.series.map((d) => <span key={d.day} className={`flex-1 rounded-t-sm ${d.views ? "bg-cta" : "bg-line-2"}`} style={{ height: d.views ? `${Math.max(12, (d.views / max) * 100)}%` : "2px" }} />)}
              </div>
            </div>
            <span className="text-dim text-xs">{plural(data.totals.visitors, t("dashboard.visitorOne"), t("dashboard.visitorMany"))} · {plural(data.sessions.total, t("dashboard.sessionOne"), t("dashboard.sessionMany"))}</span>
          </>
        ) : (
          <>
            <b className="font-display text-[38px] leading-none font-extrabold">–</b>
            <span className="text-dim text-xs">{t("dashboard.analyticsFailed")}</span>
          </>
        )}
      </Link>
    </li>
  );
}


/** The week at a glance: views per day and what was read most. */
function Week({ query, titleOf }: { query: WeekQuery; titleOf: Map<string, string> }) {
  const { t, locale } = useI18n();
  const data = query.data;
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const max = Math.max(1, ...(data?.series.map((d) => d.views) ?? [1]));
  const top = data?.posts.slice(0, 4) ?? [];
  return (
    <section aria-label={t("dashboard.yourWeek")} className={`${panel} flex flex-col lg:col-span-2`}>
      <div className="flex items-baseline px-5 pt-4 pb-1"><h2 className={`${eyebrow} m-0 flex-1`}>{t("dashboard.yourWeek")}</h2><Link to="/analytics" className="text-signal-soft text-xs hover:underline">{t("dashboard.seeAnalytics")}</Link></div>
      {query.isPending ? (
        <div className="flex flex-col gap-3 p-5"><div className="bg-muted h-32 animate-pulse rounded-xl" /><div className="bg-muted h-16 animate-pulse rounded-xl" /></div>
      ) : !data ? (
        <Empty icon={ICON.chart}>{t("dashboard.weekFailed")}</Empty>
      ) : data.totals.views === 0 ? (
        <Empty icon={ICON.chart}>{t("dashboard.noVisits")}</Empty>
      ) : (
        <>
          <div className="flex h-36 items-end gap-3 px-5 pt-4" data-testid="week-chart">
            {data.series.map((d) => (
              <div key={d.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5" title={`${plural(d.views, t("dashboard.viewOne"), t("dashboard.viewMany"))} · ${plural(d.visitors, t("dashboard.visitorOne"), t("dashboard.visitorMany"))}`}>
                <span className="text-dim text-[11px] tabular-nums">{d.views || ""}</span>
                <span className={`w-full max-w-10 rounded-t-md ${d.views ? "bg-cta" : "bg-line-2"}`} style={{ height: d.views ? `${Math.max(6, (d.views / max) * 70)}%` : "2px" }} />
                <span className="text-faint pt-0.5 text-[11px] capitalize">{weekday.format(new Date(`${d.day}T12:00:00Z`)).replace(".", "")}</span>
              </div>
            ))}
          </div>
          <div className="border-line mt-4 border-t px-5 py-4">
            <h3 className={`${eyebrow} m-0 mb-2.5`}>{t("dashboard.mostRead")}</h3>
            {top.length === 0 ? <p className="text-dim m-0 text-[13px]">{t("dashboard.noneOpened")}</p> : (
              <ol className="m-0 flex list-none flex-col gap-2 p-0">
                {top.map((row, i) => (
                  <li key={row.target} className="flex items-center gap-3 text-[13px]">
                    <span className="text-faint w-4 text-[11px] tabular-nums">{i + 1}</span>
                    <Link to="/posts/$slug" params={{ slug: row.target }} search={{}} className="min-w-0 flex-1 truncate hover:underline">{titleOf.get(row.target) ?? row.target}</Link>
                    <span className="text-dim tabular-nums">{plural(row.views, t("dashboard.topViewOne"), t("dashboard.topViewMany"))}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function Card({ title, to, all, children }: { title: string; to: To; all: string; children: ReactNode }) {
  return (
    <section aria-label={title} className={`${panel} overflow-hidden`}>
      <div className="flex items-baseline px-5 pt-4 pb-2"><h2 className={`${eyebrow} m-0 flex-1`}>{title}</h2><Link to={to} className="text-signal-soft text-xs hover:underline">{all}</Link></div>
      {children}
    </section>
  );
}

function Empty({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-5 pt-2 pb-5">
      <span className="bg-line text-dim flex size-9 flex-none items-center justify-center rounded-xl"><PathIcon d={icon} size={17} /></span>
      <p className="text-dim m-0 text-[13px] leading-relaxed">{children}</p>
    </div>
  );
}
