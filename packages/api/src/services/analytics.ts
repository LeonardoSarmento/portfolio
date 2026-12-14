import type { Database } from "@portfolio/db";
import { sql } from "drizzle-orm";

import type { TrackInput } from "../schemas/analytics";

/** One client may report this many events per window; the rest is dropped (a script gone wrong, or abuse). */
export const TRACK_LIMIT = { max: 240, windowMs: 10 * 60 * 1000 } as const;
/** Events older than this are deleted by the scheduled job. */
export const RETENTION_DAYS = 400;
/** The site's calendar is Brazil's (UTC-3, no daylight saving): a view at 22h counts for its own day. */
const SITE_OFFSET_MS = -3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type TrackResult = "recorded" | "rate_limited";

/** SHA-256 of `clientHash:day`: the same client is a different visitor each day. */
export async function dailyVisitor(clientHash: string, now: number) {
  const day = new Date(now + SITE_OFFSET_MS).toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${clientHash}:${day}`));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Stores one event unless the client has reported too many recently. The count and the insert are one
 * statement (as in `sendMessage`), so parallel requests cannot all read "under the limit".
 */
export async function recordEvent(
  db: Database,
  input: TrackInput,
  clientHash: string,
  now: number = Date.now(),
): Promise<TrackResult> {
  const visitor = await dailyVisitor(clientHash, now);
  const since = now - TRACK_LIMIT.windowMs;
  const result = await db.run(sql`
    INSERT INTO analytics_event (id, type, target_kind, target, visitor, session, value, detail, device, created_at)
    SELECT ${crypto.randomUUID()}, ${input.type}, ${input.targetKind}, ${input.target}, ${visitor}, ${input.session},
      ${input.value ?? null}, ${input.detail ?? null}, ${input.device}, ${now}
    WHERE (
      SELECT count(*) FROM analytics_event WHERE visitor = ${visitor} AND created_at > ${since}
    ) < ${TRACK_LIMIT.max}
  `);
  return result.meta.changes > 0 ? "recorded" : "rate_limited";
}

/** Deletes what is past the retention. Returns how many rows went. */
export async function pruneEvents(db: Database, now: number = Date.now()) {
  const result = await db.run(sql`DELETE FROM analytics_event WHERE created_at < ${now - RETENTION_DAYS * DAY_MS}`);
  return result.meta.changes;
}

export type TargetStats = {
  target: string;
  views: number;
  visitors: number;
  /** Mean seconds the page was on screen, null while there is no sample. */
  avgSeconds: number | null;
  /** Views that reached 75% of the page / views, 0..1 (a page too short to scroll counts 0). */
  readRate: number;
  /** Links followed out of the page. */
  clicks: number;
  /** Mean time to the largest paint, in ms. */
  lcp: number | null;
};

export type Count = { name: string; count: number };

export type Totals = { views: number; visitors: number; avgSeconds: number | null; conversions: number };

export type Overview = {
  days: number;
  totals: Totals;
  /** The same numbers for the period right before this one (same length), to show the change. */
  previous: Totals;
  /** One entry per day of the range, oldest first, zero-filled. */
  series: Array<{ day: string; views: number; visitors: number }>;
  posts: Array<TargetStats>;
  projects: Array<TargetStats>;
  pages: Array<TargetStats>;
  referrers: Array<Count>;
  outbound: Array<Count>;
  conversions: Array<Count>;
  devices: Array<Count>;
  sessions: {
    total: number;
    /** Mean pages opened per session. */
    avgPages: number | null;
    /** Mean seconds on screen per session (the sum of its pages). */
    avgSeconds: number | null;
    /** Sessions that opened one page only / sessions, 0..1. */
    bounceRate: number | null;
  };
  /** Where sessions start and end, as "post:slug" / "project:slug" / "page:/path". */
  entries: Array<Count>;
  exits: Array<Count>;
  /** The most followed steps between screens (same name format). */
  flows: Array<{ from: string; to: string; count: number }>;
  /** What visitors used: search, contact, panels, filters. */
  actions: Array<Count>;
};

type StatsRow = {
  target_kind: string;
  target: string;
  views: number;
  visitors: number;
  avg_seconds: number | null;
  reads: number;
  clicks: number;
  lcp: number | null;
};

const round = (value: number | null, digits = 0) =>
  value === null ? null : Math.round(value * 10 ** digits) / 10 ** digits;

/** The author's numbers for the last `days` days (counting today), in the site's calendar. */
export async function overview(db: Database, days: number, now: number = Date.now()): Promise<Overview> {
  const todayStart = Math.floor((now + SITE_OFFSET_MS) / DAY_MS) * DAY_MS - SITE_OFFSET_MS;
  const since = todayStart - (days - 1) * DAY_MS;

  const end = todayStart + DAY_MS;
  const [stats, daily, totals, previous, refs, outs, convs, devs, sess, entries, exits, flows, actions] = await Promise.all([
    db.all<StatsRow>(sql`
      SELECT target_kind, target,
        sum(type = 'view') AS views,
        count(DISTINCT CASE WHEN type = 'view' THEN visitor END) AS visitors,
        avg(CASE WHEN type = 'time' THEN value END) AS avg_seconds,
        sum(type = 'read' AND value = 75) AS reads,
        sum(type = 'click') AS clicks,
        avg(CASE WHEN type = 'vital' AND detail = 'LCP' THEN value END) AS lcp
      FROM analytics_event
      WHERE created_at >= ${since} AND created_at < ${todayStart + DAY_MS}
      GROUP BY target_kind, target
      HAVING views > 0
      ORDER BY views DESC, target ASC
    `),
    db.all<{ day: string; views: number; visitors: number }>(sql`
      SELECT date((created_at + ${SITE_OFFSET_MS}) / 1000, 'unixepoch') AS day,
        count(*) AS views, count(DISTINCT visitor) AS visitors
      FROM analytics_event
      WHERE type = 'view' AND created_at >= ${since} AND created_at < ${todayStart + DAY_MS}
      GROUP BY day
    `),
    totalsBetween(db, since, end),
    totalsBetween(db, since - days * DAY_MS, since),
    countBy(db, "view", "detail IS NOT NULL", since, todayStart + DAY_MS),
    countBy(db, "click", "detail IS NOT NULL", since, todayStart + DAY_MS),
    countBy(db, "conversion", "detail IS NOT NULL", since, todayStart + DAY_MS),
    countBy(db, "view", "1 = 1", since, todayStart + DAY_MS, "device"),
    db.all<{ total: number; avg_pages: number | null; avg_seconds: number | null; bounced: number }>(sql`
      SELECT count(*) AS total, avg(pages) AS avg_pages, avg(secs) AS avg_seconds, sum(pages = 1) AS bounced
      FROM (
        SELECT session, sum(type = 'view') AS pages, sum(CASE WHEN type = 'time' THEN value END) AS secs
        FROM analytics_event WHERE created_at >= ${since} AND created_at < ${end}
        GROUP BY session HAVING pages > 0
      )
    `),
    edgePages(db, "ASC", since, end),
    edgePages(db, "DESC", since, end),
    db.all<{ from_page: string; to_page: string; count: number }>(sql`
      SELECT target_kind || ':' || target AS from_page, detail AS to_page, count(*) AS count
      FROM analytics_event
      WHERE type = 'nav' AND detail IS NOT NULL AND created_at >= ${since} AND created_at < ${end}
      GROUP BY from_page, to_page ORDER BY count DESC, from_page ASC LIMIT 10
    `),
    countBy(db, "action", "detail IS NOT NULL", since, end),
  ]);

  const byDay = new Map(daily.map((row) => [row.day, row]));
  const series = Array.from({ length: days }, (_, index) => {
    const day = new Date(since + index * DAY_MS + SITE_OFFSET_MS).toISOString().slice(0, 10);
    const row = byDay.get(day);
    return { day, views: row?.views ?? 0, visitors: row?.visitors ?? 0 };
  });

  const toStats = (row: StatsRow): TargetStats => ({
    target: row.target,
    views: row.views,
    visitors: row.visitors,
    avgSeconds: round(row.avg_seconds),
    readRate: Math.min(1, row.reads / row.views),
    clicks: row.clicks,
    lcp: round(row.lcp),
  });
  const ofKind = (kind: string) => stats.filter((row) => row.target_kind === kind).map(toStats);

  return {
    days,
    totals,
    previous,
    series,
    posts: ofKind("post"),
    projects: ofKind("project"),
    pages: ofKind("page"),
    referrers: refs,
    outbound: outs,
    conversions: convs,
    devices: devs,
    sessions: {
      total: sess[0]?.total ?? 0,
      avgPages: round(sess[0]?.avg_pages ?? null, 1),
      avgSeconds: round(sess[0]?.avg_seconds ?? null),
      bounceRate: sess[0]?.total ? (sess[0].bounced ?? 0) / sess[0].total : null,
    },
    entries,
    exits,
    flows: flows.map((row) => ({ from: row.from_page, to: row.to_page, count: row.count })),
    actions,
  };
}

/** Views, visitors, mean time and conversions of one stretch of time. */
async function totalsBetween(db: Database, from: number, to: number): Promise<Totals> {
  const rows = await db.all<{ views: number | null; visitors: number | null; avg_seconds: number | null; conversions: number | null }>(sql`
    SELECT sum(type = 'view') AS views,
      count(DISTINCT CASE WHEN type = 'view' THEN visitor END) AS visitors,
      avg(CASE WHEN type = 'time' THEN value END) AS avg_seconds,
      sum(type = 'conversion') AS conversions
    FROM analytics_event
    WHERE created_at >= ${from} AND created_at < ${to}
  `);
  const row = rows[0];
  return { views: row?.views ?? 0, visitors: row?.visitors ?? 0, avgSeconds: round(row?.avg_seconds ?? null), conversions: row?.conversions ?? 0 };
}

/** The first (ASC) or last (DESC) page of each session, counted. */
async function edgePages(db: Database, order: "ASC" | "DESC", from: number, to: number): Promise<Array<Count>> {
  const direction = sql.raw(order);
  return db.all<Count>(sql`
    SELECT name, count(*) AS count FROM (
      SELECT target_kind || ':' || target AS name,
        row_number() OVER (PARTITION BY session ORDER BY created_at ${direction}, id) AS rn
      FROM analytics_event WHERE type = 'view' AND created_at >= ${from} AND created_at < ${to}
    ) WHERE rn = 1 GROUP BY name ORDER BY count DESC, name ASC LIMIT 8
  `);
}

/** Top values of a column (default `detail`) for one event type. `where` is a fixed fragment, never user input. */
async function countBy(
  db: Database,
  type: string,
  where: string,
  from: number,
  to: number,
  column: "detail" | "device" = "detail",
): Promise<Array<Count>> {
  const col = sql.raw(column);
  const extra = sql.raw(where);
  const rows = await db.all<{ name: string; count: number }>(sql`
    SELECT ${col} AS name, count(*) AS count
    FROM analytics_event
    WHERE type = ${type} AND ${extra} AND created_at >= ${from} AND created_at < ${to}
    GROUP BY ${col}
    ORDER BY count DESC, name ASC
    LIMIT 10
  `);
  return rows;
}
