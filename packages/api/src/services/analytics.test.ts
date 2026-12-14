import { analyticsEvent } from "@portfolio/db/schema/analytics";
import { describe, expect, it } from "vite-plus/test";

import { createTestDb } from "@portfolio/db/testing/d1";
import type { TrackInput } from "../schemas/analytics";
import { RETENTION_DAYS, TRACK_LIMIT, dailyVisitor, overview, pruneEvents, recordEvent } from "./analytics";

const DAY = 24 * 60 * 60 * 1000;
// 2026-12-10 15:00 in São Paulo (18:00 UTC).
const NOW = Date.UTC(2026, 11, 10, 18, 0, 0);

const event = (over: Partial<TrackInput> = {}): TrackInput => ({
  type: "view",
  targetKind: "post",
  target: "ola-mundo",
  session: "sessao-aaaaaaaa",
  device: "desktop",
  ...over,
});

describe("recordEvent", () => {
  it("stores the event with a hashed visitor, never the client hash", async () => {
    const db = createTestDb();
    expect(await recordEvent(db, event({ detail: "google.com" }), "client-a", NOW)).toBe("recorded");
    const rows = await db.select().from(analyticsEvent);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ type: "view", target: "ola-mundo", detail: "google.com", device: "desktop" });
    expect(rows[0]?.visitor).toBe(await dailyVisitor("client-a", NOW));
    expect(rows[0]?.visitor).not.toContain("client-a");
  });

  it("makes the same client a different visitor on another day", async () => {
    expect(await dailyVisitor("client-a", NOW)).not.toBe(await dailyVisitor("client-a", NOW + DAY));
    expect(await dailyVisitor("client-a", NOW)).toBe(await dailyVisitor("client-a", NOW + 1000));
  });

  it("drops a client past the limit but not other clients", async () => {
    const db = createTestDb();
    for (let i = 0; i < TRACK_LIMIT.max; i += 1) {
      await recordEvent(db, event(), "client-a", NOW + i);
    }
    expect(await recordEvent(db, event(), "client-a", NOW + 1000)).toBe("rate_limited");
    expect(await recordEvent(db, event(), "client-b", NOW + 1000)).toBe("recorded");
    expect(await recordEvent(db, event(), "client-a", NOW + TRACK_LIMIT.windowMs + 1000)).toBe("recorded");
  });
});

describe("overview", () => {
  it("counts views and unique visitors per target, and fills the empty days", async () => {
    const db = createTestDb();
    await recordEvent(db, event(), "a", NOW);
    await recordEvent(db, event(), "a", NOW + 1000);
    await recordEvent(db, event(), "b", NOW + 2000);
    await recordEvent(db, event({ target: "outro", session: "sessao-bbbbbbbb" }), "b", NOW + 3000);
    await recordEvent(db, event({ targetKind: "project", target: "portfolio" }), "c", NOW - DAY);

    const result = await overview(db, 7, NOW);
    expect(result.totals).toMatchObject({ views: 5, visitors: 3 });
    expect(result.posts.map((p) => [p.target, p.views, p.visitors])).toEqual([
      ["ola-mundo", 3, 2],
      ["outro", 1, 1],
    ]);
    expect(result.projects).toHaveLength(1);
    expect(result.series).toHaveLength(7);
    expect(result.series.at(-1)).toMatchObject({ day: "2026-12-10", views: 4, visitors: 2 });
    expect(result.series.at(-2)).toMatchObject({ day: "2026-12-09", views: 1 });
    expect(result.series[0]).toMatchObject({ day: "2026-12-04", views: 0, visitors: 0 });
  });

  it("measures reading, time, clicks, LCP, referrers and conversions", async () => {
    const db = createTestDb();
    await recordEvent(db, event({ detail: "google.com" }), "a", NOW);
    await recordEvent(db, event({ session: "sessao-bbbbbbbb", detail: "direto" }), "b", NOW);
    await recordEvent(db, event({ type: "read", value: 75 }), "a", NOW);
    await recordEvent(db, event({ type: "read", value: 25 }), "b", NOW);
    await recordEvent(db, event({ type: "time", value: 40 }), "a", NOW);
    await recordEvent(db, event({ type: "time", value: 20 }), "b", NOW);
    await recordEvent(db, event({ type: "click", detail: "https://github.com/x" }), "a", NOW);
    await recordEvent(db, event({ type: "vital", value: 1200, detail: "LCP" }), "a", NOW);
    await recordEvent(db, event({ type: "conversion", targetKind: "page", target: "/contato", detail: "contact_sent" }), "a", NOW);

    const result = await overview(db, 7, NOW);
    expect(result.posts[0]).toMatchObject({ views: 2, avgSeconds: 30, readRate: 0.5, clicks: 1, lcp: 1200 });
    expect(result.referrers).toEqual([
      { name: "direto", count: 1 },
      { name: "google.com", count: 1 },
    ]);
    expect(result.outbound).toEqual([{ name: "https://github.com/x", count: 1 }]);
    expect(result.conversions).toEqual([{ name: "contact_sent", count: 1 }]);
    expect(result.totals.conversions).toBe(1);
    expect(result.devices).toEqual([{ name: "desktop", count: 2 }]);
  });

  it("leaves out what is before the range, and is empty without data", async () => {
    const db = createTestDb();
    expect((await overview(db, 7, NOW)).totals).toEqual({ views: 0, visitors: 0, avgSeconds: null, conversions: 0 });
    await recordEvent(db, event(), "a", NOW - 8 * DAY);
    expect((await overview(db, 7, NOW)).totals.views).toBe(0);
    expect((await overview(db, 30, NOW)).totals.views).toBe(1);
  });
});

describe("sessions, flows and actions", () => {
  it("measures pages per session, bounce, entry and exit pages, steps between screens and actions", async () => {
    const db = createTestDb();
    const A = "sessao-aaaaaaaa";
    const B = "sessao-bbbbbbbb";
    // Session A: home → post → project, 30 s + 10 s on screen. Session B: one page and gone.
    await recordEvent(db, event({ session: A, targetKind: "page", target: "/" }), "a", NOW);
    await recordEvent(db, event({ session: A, type: "nav", targetKind: "page", target: "/", detail: "post:ola-mundo" }), "a", NOW + 1000);
    await recordEvent(db, event({ session: A }), "a", NOW + 2000);
    await recordEvent(db, event({ session: A, type: "nav", detail: "project:portfolio" }), "a", NOW + 3000);
    await recordEvent(db, event({ session: A, targetKind: "project", target: "portfolio" }), "a", NOW + 4000);
    await recordEvent(db, event({ session: A, type: "time", value: 30 }), "a", NOW + 5000);
    await recordEvent(db, event({ session: A, type: "time", value: 10, targetKind: "project", target: "portfolio" }), "a", NOW + 6000);
    await recordEvent(db, event({ session: B, targetKind: "page", target: "/" }), "b", NOW);
    await recordEvent(db, event({ session: B, type: "action", targetKind: "page", target: "/", detail: "search" }), "b", NOW + 1000);
    await recordEvent(db, event({ session: B, type: "action", targetKind: "page", target: "/", detail: "search" }), "b", NOW + 2000);

    const result = await overview(db, 7, NOW + 10_000);
    expect(result.sessions).toEqual({ total: 2, avgPages: 2, avgSeconds: 40, bounceRate: 0.5 });
    expect(result.entries).toEqual([{ name: "page:/", count: 2 }]);
    expect(result.exits).toEqual([
      { name: "page:/", count: 1 },
      { name: "project:portfolio", count: 1 },
    ]);
    expect(result.flows).toEqual([
      { from: "page:/", to: "post:ola-mundo", count: 1 },
      { from: "post:ola-mundo", to: "project:portfolio", count: 1 },
    ]);
    expect(result.actions).toEqual([{ name: "search", count: 2 }]);
  });

  it("has no sessions without data", async () => {
    const result = await overview(createTestDb(), 7, NOW);
    expect(result.sessions).toEqual({ total: 0, avgPages: null, avgSeconds: null, bounceRate: null });
  });
});

describe("previous period", () => {
  it("counts the stretch right before the range, for the comparison", async () => {
    const db = createTestDb();
    await recordEvent(db, event(), "a", NOW);
    await recordEvent(db, event(), "b", NOW - 8 * DAY);
    await recordEvent(db, event(), "c", NOW - 9 * DAY);
    await recordEvent(db, event({ type: "time", value: 20 }), "c", NOW - 9 * DAY);
    await recordEvent(db, event(), "d", NOW - 20 * DAY);
    const result = await overview(db, 7, NOW);
    expect(result.totals.views).toBe(1);
    expect(result.previous).toEqual({ views: 2, visitors: 2, avgSeconds: 20, conversions: 0 });
  });
});

describe("pruneEvents", () => {
  it("deletes only what is past the retention", async () => {
    const db = createTestDb();
    await recordEvent(db, event(), "a", NOW - (RETENTION_DAYS + 1) * DAY);
    await recordEvent(db, event(), "b", NOW);
    expect(await pruneEvents(db, NOW)).toBe(1);
    expect(await db.select().from(analyticsEvent)).toHaveLength(1);
  });
});
