import { describe, expect, it } from "vite-plus/test";

import { createTestDb } from "@portfolio/db/testing/d1";
import { fetchGithub, getGithub, syncGithub } from "./github";

const repo = (name: string, language: string | null, stars = 0, fork = false) => ({ name, language, stargazers_count: stars, fork });

/** A GitHub that answers the two kinds of call the sync makes. */
function fakeGithub(options: { profile?: unknown; repos?: Array<unknown>; status?: number } = {}) {
  const calls: Array<string> = [];
  const doFetch = (async (url: string) => {
    calls.push(url);
    if (options.status && options.status !== 200) {
      return new Response("{}", { status: options.status });
    }
    if (url.includes("/repos")) {
      return Response.json(options.repos ?? []);
    }
    return Response.json(options.profile ?? { public_repos: 3, created_at: "2022-05-10T12:00:00Z" });
  }) as unknown as typeof fetch;
  return { doFetch, calls };
}

const repos = [repo("portfolio", "TypeScript", 4), repo("data-table", "TypeScript", 1), repo("games", "Python"), repo("LeonardoSarmento", "Markdown"), repo("forked", "Go", 9, true), repo("empty", null)];

describe("fetchGithub", () => {
  it("sends the token, when there is one, on every call; and no authorization without it", async () => {
    const seen: Array<string | null> = [];
    const spy = (async (url: string, init?: RequestInit) => {
      seen.push(new Headers(init?.headers).get("authorization"));
      return url.includes("/repos") ? Response.json([]) : Response.json({ public_repos: 0, created_at: "2022-05-10T12:00:00Z" });
    }) as unknown as typeof fetch;
    await fetchGithub("x", spy, "segredo");
    expect(seen).toEqual(["Bearer segredo", "Bearer segredo"]);
    seen.length = 0;
    await fetchGithub("x", spy);
    expect(seen).toEqual([null, null]);
  });

  it("counts the own repositories by language, leaving out forks and the profile README, and keeps the stars by name", async () => {
    const { doFetch } = fakeGithub({ repos });
    const data = await fetchGithub("LeonardoSarmento", doFetch);
    expect(data.languages).toEqual([["TypeScript", 2], ["Python", 1]]);
    expect(data.since).toBe(2022);
    expect(data.publicRepos).toBe(3);
    expect(data.repos.portfolio).toEqual({ stars: 4, language: "TypeScript" });
    expect(data.repos.forked).toEqual({ stars: 9, language: "Go" });
    expect(data.repos.empty).toEqual({ stars: 0, language: null });
  });

  it("falls back to the anonymous call when GitHub refuses the token (401)", async () => {
    const spy = (async (url: string, init?: RequestInit) => {
      if (new Headers(init?.headers).has("authorization")) {
        return new Response("{}", { status: 401 });
      }
      return url.includes("/repos") ? Response.json([]) : Response.json({ public_repos: 0, created_at: "2022-05-10T12:00:00Z" });
    }) as unknown as typeof fetch;
    await expect(fetchGithub("x", spy, "vencido")).resolves.toMatchObject({ since: 2022 });
  });

  it("reads the next page only while a page is full", async () => {
    const full = Array.from({ length: 100 }, (_, i) => repo(`r${i}`, "TypeScript"));
    const { doFetch, calls } = fakeGithub({ repos: full });
    await fetchGithub("LeonardoSarmento", doFetch);
    expect(calls.filter((url) => url.includes("/repos"))).toHaveLength(3);
    const few = fakeGithub({ repos });
    await fetchGithub("LeonardoSarmento", few.doFetch);
    expect(few.calls.filter((url) => url.includes("/repos"))).toHaveLength(1);
  });

  it("throws when the list of repositories is not a list (an error body, a string)", async () => {
    const odd = (body: unknown) => ((async (url: string) => (url.includes("/repos") ? Response.json(body) : Response.json({ public_repos: 1, created_at: "2022-01-01T00:00:00Z" }))) as unknown as typeof fetch);
    await expect(fetchGithub("x", odd({ message: "API rate limit exceeded" }))).rejects.toThrow("formato inesperado");
    await expect(fetchGithub("x", odd("oops"))).rejects.toThrow("formato inesperado");
    await expect(fetchGithub("x", odd(null))).rejects.toThrow("formato inesperado");
  });

  it("throws when GitHub does not answer well or the profile has no creation date", async () => {
    await expect(fetchGithub("x", fakeGithub({ status: 403 }).doFetch)).rejects.toThrow("403");
    await expect(fetchGithub("x", fakeGithub({ profile: { public_repos: 2 } }).doFetch)).rejects.toThrow("data de criação");
  });
});

describe("syncGithub", () => {
  it("stores the snapshot and serves it back with the time of the sync", async () => {
    const db = createTestDb();
    expect(await getGithub(db)).toBeNull();
    const now = new Date("2026-12-13T05:17:00Z");
    expect(await syncGithub(db, { fetch: fakeGithub({ repos }).doFetch, now })).toEqual({ ok: true, repos: 6 });
    const saved = await getGithub(db);
    expect(saved?.publicRepos).toBe(3);
    expect(saved?.syncedAt).toBe(now.toISOString());
  });

  it("replaces the snapshot on the next sync (one row)", async () => {
    const db = createTestDb();
    await syncGithub(db, { fetch: fakeGithub({ repos }).doFetch, now: new Date("2026-12-12T00:00:00Z") });
    await syncGithub(db, { fetch: fakeGithub({ repos: [repo("only", "Rust", 2)], profile: { public_repos: 1, created_at: "2021-01-01T00:00:00Z" } }).doFetch, now: new Date("2026-12-13T00:00:00Z") });
    const saved = await getGithub(db);
    expect(saved?.languages).toEqual([["Rust", 1]]);
    expect(saved?.since).toBe(2021);
  });

  it("keeps the last good snapshot when GitHub fails", async () => {
    const db = createTestDb();
    await syncGithub(db, { fetch: fakeGithub({ repos }).doFetch, now: new Date("2026-12-12T00:00:00Z") });
    const result = await syncGithub(db, { fetch: fakeGithub({ status: 500 }).doFetch, now: new Date("2026-12-13T00:00:00Z") });
    expect(result).toMatchObject({ ok: false, reason: "failed" });
    expect((await getGithub(db))?.publicRepos).toBe(3);
  });

  it("leaves a young snapshot alone when asked to (the author's refresh button)", async () => {
    const db = createTestDb();
    const first = new Date("2026-12-13T00:00:00Z");
    await syncGithub(db, { fetch: fakeGithub({ repos }).doFetch, now: first });
    const { doFetch, calls } = fakeGithub({ repos });
    const soon = await syncGithub(db, { fetch: doFetch, now: new Date(first.getTime() + 5 * 60_000), onlyIfOlderThanMs: 10 * 60_000 });
    expect(soon).toEqual({ ok: false, reason: "recent" });
    expect(calls).toHaveLength(0);
    const later = await syncGithub(db, { fetch: doFetch, now: new Date(first.getTime() + 11 * 60_000), onlyIfOlderThanMs: 10 * 60_000 });
    expect(later.ok).toBe(true);
  });
});
