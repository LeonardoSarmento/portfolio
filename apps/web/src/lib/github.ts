import { useQuery } from "@tanstack/react-query";
import type { Github } from "@portfolio/api/services/github";

import { useI18n } from "@/i18n/react";
import { ABOUT } from "@/lib/about";
import { aboutFor } from "@/lib/about-text";
import { dayOf } from "@/lib/dates";
import { useTRPC } from "@/utils/trpc";

type Static = typeof ABOUT.github;

export type GithubView = Omit<Static, "snapshot"> & {
  /** "Atualizado do GitHub em 13/12/2026." or, before the first sync, the date of the copy kept in the code. */
  note: string;
  /** Whether the numbers come from the synced snapshot. */
  live: boolean;
};

const brDay = (day: string) => day.split("-").reverse().join("/");

/**
 * The About page's GitHub block: the repositories worth opening and their texts are the author's own (curated, in
 * `ABOUT`), while the totals, the languages and each card's stars and language come from the synced snapshot. Before
 * the first sync (or if it cannot be read) the copy kept in the code is shown, and says so.
 */
/** How the note under the block is worded: the original (pt-BR) unless the caller passes the page's language. */
export type GithubNotes = { updated: (day: string) => string; snapshot: (day: string) => string };
const PT_NOTES: GithubNotes = { updated: (day) => `Atualizado do GitHub em ${day}.`, snapshot: (day) => `Retrato do perfil público do GitHub em ${day}.` };

export function mergeGithub(base: Static, live: Github | null, notes: GithubNotes = PT_NOTES): GithubView {
  const { snapshot, ...rest } = base;
  if (!live) {
    return { ...rest, live: false, note: notes.snapshot(brDay(snapshot)) };
  }
  return {
    ...rest,
    since: live.since,
    publicRepos: live.publicRepos,
    languages: live.languages.length > 0 ? live.languages : base.languages,
    repos: base.repos.map((repo) => {
      const facts = live.repos[repo.name];
      return facts ? { ...repo, stars: facts.stars, language: facts.language ?? repo.language } : repo;
    }),
    live: true,
    note: notes.updated(brDay(dayOf(live.syncedAt))),
  };
}

/** The block's data: live when the server has a snapshot, the copy in the code otherwise. Never throws into the page. */
export function useGithub(): GithubView {
  const trpc = useTRPC();
  const live = useQuery({ ...trpc.about.github.queryOptions(), retry: false, meta: { silent: true } });
  const { t, locale } = useI18n();
  return mergeGithub(aboutFor(locale).github, live.data ?? null, { updated: (day) => t("about.githubUpdated", day), snapshot: (day) => t("about.githubSnapshot", day) });
}
