import type { Translate } from "@/i18n/translate";

/** The part of a post the archive needs. */
export type ArchivePost = { slug: string; subject: string; date: string; labels: Array<string>; preview: string };

export type ArchiveMonth<T extends ArchivePost = ArchivePost> = {
  key: string;
  month: number;
  posts: Array<T>;
  /** Months with no post at all between this one and the next newer one (0 when they are neighbours). */
  quiet: number;
};
export type ArchiveYear<T extends ArchivePost = ArchivePost> = { year: number; count: number; months: Array<ArchiveMonth<T>> };

/** Whole months from `fromKey` to `toKey` ("2024-08" → "2026-12" is 28); negative when it is the other way round. */
export function monthsBetween(fromKey: string, toKey: string) {
  const [fy, fm] = fromKey.split("-").map(Number) as [number, number];
  const [ty, tm] = toKey.split("-").map(Number) as [number, number];
  return (ty - fy) * 12 + (tm - fm);
}

/** How a language says "how long ago": the three shapes below. */
export type AgoWords = { thisMonth: string; monthsAgo: (months: number) => string; yearsAgo: (years: number, rest: number) => string };

const PT_AGO: AgoWords = {
  thisMonth: "este mês",
  monthsAgo: (months) => (months === 1 ? "há 1 mês" : `há ${months} meses`),
  yearsAgo: (years, rest) => {
    const y = years === 1 ? "1 ano" : `${years} anos`;
    return rest === 0 ? `há ${y}` : `há ${y} e ${rest === 1 ? "1 mês" : `${rest} meses`}`;
  },
};

/** "este mês", "há 1 mês", "há 8 meses", "há 1 ano", "há 2 anos e 3 meses": how long ago a month was. */
export const agoWords = (t: Translate): AgoWords => ({
  thisMonth: t("archive.thisMonth"),
  monthsAgo: (months) => t("archive.monthsAgo", months),
  yearsAgo: (years, rest) => t("archive.yearsAgo", years, rest),
});

export function ago(key: string, nowKey: string, words: AgoWords = PT_AGO) {
  const months = monthsBetween(key, nowKey);
  if (months <= 0) {return words.thisMonth;}
  if (months < 12) {return words.monthsAgo(months);}
  return words.yearsAgo(Math.floor(months / 12), months % 12);
}

/**
 * The archive: every post grouped by year and month, newest first (the years, the months and the posts inside a
 * month), with the quiet stretches between months that have posts. A post whose date is not a calendar day
 * ("yyyy-mm-dd") has nowhere to stand and is left out.
 */
export function groupArchive<T extends ArchivePost>(posts: ReadonlyArray<T>): Array<ArchiveYear<T>> {
  const years = new Map<number, Map<string, Omit<ArchiveMonth<T>, "quiet">>>();
  for (const post of posts) {
    const match = /^(\d{4})-(\d{2})-\d{2}/.exec(post.date);
    if (!match) {continue;}
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month < 1 || month > 12) {continue;}
    const key = `${match[1]}-${match[2]}`;
    const months = years.get(year) ?? new Map<string, Omit<ArchiveMonth<T>, "quiet">>();
    const entry = months.get(key) ?? { key, month, posts: [] };
    entry.posts.push(post);
    months.set(key, entry);
    years.set(year, months);
  }
  const grouped = [...years]
    .sort((a, b) => b[0] - a[0])
    .map(([year, months]) => {
      const list = [...months.values()]
        .sort((a, b) => b.key.localeCompare(a.key))
        .map((month) => ({ ...month, quiet: 0, posts: [...month.posts].sort((a, b) => b.date.localeCompare(a.date)) }));
      return { year, count: list.reduce((sum, month) => sum + month.posts.length, 0), months: list };
    });
  // The quiet stretch before each month is counted against the previous (newer) month in the whole list, years included.
  let newer: string | null = null;
  for (const year of grouped) {
    for (const month of year.months) {
      if (newer) {month.quiet = Math.max(0, monthsBetween(month.key, newer) - 1);}
      newer = month.key;
    }
  }
  return grouped;
}
