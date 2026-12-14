import { describe, expect, it } from "vite-plus/test";

import { ABOUT } from "./about";
import { mergeGithub } from "./github";

const live = {
  user: "LeonardoSarmento",
  since: 2021,
  publicRepos: 31,
  languages: [["Rust", 5], ["TypeScript", 3]] as Array<[string, number]>,
  repos: { portfolio: { stars: 40, language: "TypeScript" }, "data-table": { stars: 7, language: null } },
  syncedAt: "2026-12-13T05:17:00.000Z",
};

describe("mergeGithub", () => {
  it("before the first sync it is the copy in the code, and says so", () => {
    const view = mergeGithub(ABOUT.github, null);
    expect(view.live).toBe(false);
    expect(view.publicRepos).toBe(ABOUT.github.publicRepos);
    expect(view.repos).toEqual(ABOUT.github.repos);
    expect(view.note).toBe("Retrato do perfil público do GitHub em 11/12/2026.");
  });

  it("with a snapshot the totals, languages and stars are the live ones, and the curated texts stay", () => {
    const view = mergeGithub(ABOUT.github, live);
    expect(view.live).toBe(true);
    expect(view.publicRepos).toBe(31);
    expect(view.since).toBe(2021);
    expect(view.languages).toEqual(live.languages);
    const portfolio = view.repos.find((r) => r.name === "portfolio")!;
    expect(portfolio.stars).toBe(40);
    expect(portfolio.about).toBe(ABOUT.github.repos.find((r) => r.name === "portfolio")!.about);
    expect(view.repos).toHaveLength(ABOUT.github.repos.length);
    expect(view.note).toBe("Atualizado do GitHub em 13/12/2026.");
  });

  it("keeps the curated language when GitHub gives none, and a repository the snapshot does not know as it is", () => {
    const view = mergeGithub(ABOUT.github, live);
    expect(view.repos.find((r) => r.name === "data-table")).toMatchObject({ stars: 7, language: "TypeScript" });
    const untouched = view.repos.find((r) => r.name === "games")!;
    expect(untouched).toEqual(ABOUT.github.repos.find((r) => r.name === "games"));
  });

  it("falls back to the curated languages when the snapshot has none", () => {
    expect(mergeGithub(ABOUT.github, { ...live, languages: [] }).languages).toEqual(ABOUT.github.languages);
  });
});
