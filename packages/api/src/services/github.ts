import type { Database } from "@portfolio/db";
import { GITHUB_SNAPSHOT_ID, githubSnapshot } from "@portfolio/db/schema/github";
import { eq } from "drizzle-orm";

type Fetch = typeof fetch;

/** The public profile whose numbers the About page shows. */
export const GITHUB_USER = "LeonardoSarmento";
/** The author's refresh does nothing if the last sync is younger than this (GitHub allows 60 anonymous calls an hour). */
export const REFRESH_AFTER_MS = 10 * 60 * 1000;

/** What the About page needs from GitHub: the totals, and the stars and language of each repository by name. */
export type GithubData = {
  user: string;
  /** The year the account was created. */
  since: number;
  publicRepos: number;
  /** Own repositories (forks and the profile README left out) by main language, most first. */
  languages: Array<[string, number]>;
  /** Every repository of the profile by name, for the curated cards to read their live numbers from. */
  repos: Record<string, { stars: number; language: string | null }>;
};

export type Github = GithubData & { syncedAt: string };

type RawUser = { public_repos?: unknown; created_at?: unknown };
type RawRepo = { name?: unknown; fork?: unknown; language?: unknown; stargazers_count?: unknown };

const HEADERS = { accept: "application/vnd.github+json", "user-agent": "portfolio-sync" } as const;
const PAGES = 3;

async function getJson<T>(url: string, doFetch: Fetch, token?: string): Promise<T> {
  // With a token GitHub counts the calls against the token (5000 an hour), not against the IP the Worker shares.
  let response = await doFetch(url, { headers: token ? { ...HEADERS, authorization: `Bearer ${token}` } : HEADERS });
  // A token GitHub refuses (expired, revoked, mistyped) must not stop the sync: the public data answers without it.
  if (response.status === 401 && token) {
    response = await doFetch(url, { headers: HEADERS });
  }
  if (!response.ok) {
    throw new Error(`GitHub respondeu ${response.status}`);
  }
  return (await response.json()) as T;
}

/** Reads the public profile and its repositories (up to 300). Throws when GitHub does not answer well. */
export async function fetchGithub(user: string = GITHUB_USER, doFetch: Fetch = fetch, token?: string): Promise<GithubData> {
  const profile = await getJson<RawUser>(`https://api.github.com/users/${user}`, doFetch, token);
  const raw: Array<RawRepo> = [];
  for (let page = 1; page <= PAGES; page += 1) {
    const batch = await getJson<Array<RawRepo>>(`https://api.github.com/users/${user}/repos?type=owner&per_page=100&page=${page}`, doFetch, token);
    // Anything but a list (an error body, a string) is not a repository page: fail, and the last good snapshot stays.
    if (!Array.isArray(batch)) {
      throw new Error("GitHub respondeu a lista de repositórios em um formato inesperado");
    }
    raw.push(...batch);
    if (batch.length < 100) {
      break;
    }
  }
  const createdAt = typeof profile.created_at === "string" ? new Date(profile.created_at) : null;
  const publicRepos = typeof profile.public_repos === "number" ? profile.public_repos : raw.length;
  if (!createdAt || Number.isNaN(createdAt.getTime())) {
    throw new Error("GitHub respondeu sem a data de criação da conta");
  }

  const repos: GithubData["repos"] = {};
  const counts = new Map<string, number>();
  for (const repo of raw) {
    if (typeof repo.name !== "string") {
      continue;
    }
    const language = typeof repo.language === "string" ? repo.language : null;
    repos[repo.name] = { stars: typeof repo.stargazers_count === "number" ? repo.stargazers_count : 0, language };
    // The profile README (a repository named like the user) and forks are not the author's projects.
    if (repo.fork !== true && repo.name.toLowerCase() !== user.toLowerCase() && language) {
      counts.set(language, (counts.get(language) ?? 0) + 1);
    }
  }
  const languages = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return { user, since: createdAt.getUTCFullYear(), publicRepos, languages, repos };
}

/** The last good snapshot, or null before the first sync. */
export async function getGithub(db: Database): Promise<Github | null> {
  const [row] = await db.select().from(githubSnapshot).where(eq(githubSnapshot.id, GITHUB_SNAPSHOT_ID)).limit(1);
  if (!row) {
    return null;
  }
  return { ...(row.data as unknown as GithubData), syncedAt: row.syncedAt.toISOString() };
}

export type SyncGithubResult = { ok: true; repos: number } | { ok: false; reason: "recent" | "failed"; error?: string };

/**
 * One sync: reads GitHub and stores the snapshot. When GitHub fails, the previous snapshot stays (the page keeps its
 * last good numbers). With `onlyIfOlderThanMs`, a snapshot that young is left alone.
 */
export async function syncGithub(
  db: Database,
  options: { user?: string; fetch?: Fetch; now?: Date; onlyIfOlderThanMs?: number; token?: string } = {},
): Promise<SyncGithubResult> {
  const now = options.now ?? new Date();
  if (options.onlyIfOlderThanMs !== undefined) {
    const current = await getGithub(db);
    if (current && now.getTime() - new Date(current.syncedAt).getTime() < options.onlyIfOlderThanMs) {
      return { ok: false, reason: "recent" };
    }
  }
  let data: GithubData;
  try {
    data = await fetchGithub(options.user, options.fetch, options.token);
  } catch (error) {
    return { ok: false, reason: "failed", error: error instanceof Error ? error.message : "erro desconhecido" };
  }
  await db
    .insert(githubSnapshot)
    .values({ id: GITHUB_SNAPSHOT_ID, data: data as unknown as Record<string, unknown>, syncedAt: now })
    .onConflictDoUpdate({ target: githubSnapshot.id, set: { data: data as unknown as Record<string, unknown>, syncedAt: now } });
  return { ok: true, repos: Object.keys(data.repos).length };
}

