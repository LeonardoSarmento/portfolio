import { instagramPost, instagramToken } from "@portfolio/db/schema/instagram";
import { createTestDb } from "@portfolio/db/testing/d1";
import { describe, expect, it } from "vite-plus/test";

import { appRouter } from "../routers/index";
import { createTestContext } from "../testing/context";
import { listFeed, syncFeed, toFeedPost } from "./instagram";

const NOW = new Date("2026-12-12T00:00:00Z");
const media = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  media_type: "IMAGE",
  media_url: `https://cdn.test/${id}.jpg`,
  permalink: `https://www.instagram.com/p/${id}/`,
  caption: `legenda ${id}`,
  timestamp: "2026-12-10T10:00:00+0000",
  ...extra,
});

/** A fake Instagram: records each URL asked and answers by path. */
function fakeInstagram(data: Array<unknown>, opts: { status?: number } = {}) {
  const calls: Array<string> = [];
  const doFetch = (async (input: URL | string) => {
    const url = new URL(String(input));
    calls.push(url.pathname);
    if (opts.status) {return new Response("{}", { status: opts.status });}
    if (url.pathname === "/refresh_access_token") {
      return Response.json({ access_token: "novo-token", token_type: "bearer", expires_in: 5_184_000 });
    }
    return Response.json({ data });
  }) as typeof fetch;
  return { doFetch, calls };
}

describe("toFeedPost", () => {
  it("uses the thumbnail for a video and falls back to it when media_url is missing", () => {
    expect(toFeedPost(media("v", { media_type: "VIDEO", thumbnail_url: "https://cdn.test/t.jpg" }))?.imageUrl).toBe("https://cdn.test/t.jpg");
    expect(toFeedPost(media("i", { media_url: undefined, thumbnail_url: "https://cdn.test/t.jpg" }))?.imageUrl).toBe("https://cdn.test/t.jpg");
  });

  it("drops items it cannot draw or link to", () => {
    expect(toFeedPost(media("v", { media_type: "VIDEO" }))).toBeNull();
    expect(toFeedPost(media("x", { permalink: "http://insecure.test" }))).toBeNull();
    expect(toFeedPost(media("x", { timestamp: "nao-e-data" }))).toBeNull();
  });
});

describe("syncFeed", () => {
  it("does nothing without a token", async () => {
    const db = createTestDb();
    await expect(syncFeed(db, { now: NOW })).resolves.toEqual({ ok: false, reason: "no-token" });
  });

  it("stores the posts from the seed token, replacing the ones that left the feed", async () => {
    const db = createTestDb();
    await db.insert(instagramPost).values({ id: "velho", mediaType: "IMAGE", imageUrl: "https://cdn.test/o.jpg", permalink: "https://www.instagram.com/p/velho/", postedAt: new Date(0) });
    const { doFetch } = fakeInstagram([media("a"), media("b")]);
    await expect(syncFeed(db, { seedToken: "semente", now: NOW, fetch: doFetch })).resolves.toMatchObject({ ok: true, posts: 2 });
    expect((await listFeed(db)).map((p) => p.id).toSorted()).toEqual(["a", "b"]);
  });

  it("renews a token close to expiring and keeps the new one", async () => {
    const db = createTestDb();
    await db.insert(instagramToken).values({ id: "main", token: "antigo", expiresAt: new Date(NOW.getTime() + 5 * 86_400_000) });
    const { doFetch, calls } = fakeInstagram([media("a")]);
    await expect(syncFeed(db, { now: NOW, fetch: doFetch })).resolves.toMatchObject({ ok: true, renewed: true });
    expect(calls[0]).toBe("/refresh_access_token");
    const [row] = await db.select().from(instagramToken);
    expect(row?.token).toBe("novo-token");
    expect(row?.expiresAt.getTime()).toBe(NOW.getTime() + 5_184_000_000);
  });

  it("does not renew a fresh token", async () => {
    const db = createTestDb();
    await db.insert(instagramToken).values({ id: "main", token: "atual", expiresAt: new Date(NOW.getTime() + 50 * 86_400_000) });
    const { doFetch, calls } = fakeInstagram([media("a")]);
    await syncFeed(db, { now: NOW, fetch: doFetch });
    expect(calls).not.toContain("/refresh_access_token");
  });

  it("fails instead of wiping the cache when posts came back but none could be read", async () => {
    const db = createTestDb();
    await syncFeed(db, { seedToken: "t", now: NOW, fetch: fakeInstagram([media("a")]).doFetch });
    const result = await syncFeed(db, { now: NOW, fetch: fakeInstagram([media("a", { permalink: undefined })]).doFetch });
    expect(result).toMatchObject({ ok: false, reason: "failed" });
    expect(await listFeed(db)).toHaveLength(1);
  });

  it("clears the cache when Instagram really has no posts", async () => {
    const db = createTestDb();
    await syncFeed(db, { seedToken: "t", now: NOW, fetch: fakeInstagram([media("a")]).doFetch });
    await syncFeed(db, { now: NOW, fetch: fakeInstagram([]).doFetch });
    expect(await listFeed(db)).toHaveLength(0);
  });

  it("renews a seed token on the first run, whatever its age", async () => {
    const db = createTestDb();
    const { doFetch, calls } = fakeInstagram([media("a")]);
    await syncFeed(db, { seedToken: "semente", now: NOW, fetch: doFetch });
    expect(calls[0]).toBe("/refresh_access_token");
    expect((await db.select().from(instagramToken))[0]?.token).toBe("novo-token");
  });

  it("still syncs when the renewal fails, and reports it", async () => {
    const db = createTestDb();
    const doFetch = (async (input: URL | string) =>
      new URL(String(input)).pathname === "/refresh_access_token"
        ? new Response("{}", { status: 400 })
        : Response.json({ data: [media("a")] })) as typeof fetch;
    await expect(syncFeed(db, { seedToken: "semente", now: NOW, fetch: doFetch })).resolves.toMatchObject({ ok: true, renewed: false });
    expect((await db.select().from(instagramToken))[0]?.lastError).toContain("renovar");
    expect(await listFeed(db)).toHaveLength(1);
  });

  it("keeps the last good feed and records the error when Instagram fails, without the token", async () => {
    const db = createTestDb();
    await syncFeed(db, { seedToken: "segredo", now: NOW, fetch: fakeInstagram([media("a")]).doFetch });
    const failed = await syncFeed(db, { now: NOW, fetch: fakeInstagram([], { status: 400 }).doFetch });
    expect(failed).toMatchObject({ ok: false, reason: "failed" });
    expect(JSON.stringify(failed)).not.toContain("segredo");
    expect(await listFeed(db)).toHaveLength(1);
    const [row] = await db.select().from(instagramToken);
    expect(row?.lastError).toContain("400");
  });
});

describe("instagram.feed", () => {
  it("is public, returns the cache and never the token", async () => {
    const ctx = createTestContext();
    await syncFeed(ctx.db, { seedToken: "segredo", now: NOW, fetch: fakeInstagram([media("a")]).doFetch });
    const feed = await appRouter.createCaller(ctx).instagram.feed();
    expect(feed).toEqual([expect.objectContaining({ id: "a", isVideo: false })]);
    expect(JSON.stringify(feed)).not.toContain("segredo");
  });
});
