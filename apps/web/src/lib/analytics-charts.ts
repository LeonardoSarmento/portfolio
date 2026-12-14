/** Numbers shaped for the charts of the analytics screens: pure functions, no React, so they can be tested alone. */

export type DayPoint = { day: string; views: number; visitors: number };

/** The first and last day of a series, "yyyy-mm-dd" (the site's own days, which are UTC dates). */
const utcDate = (day: string) => new Date(`${day}T12:00:00Z`);

/** "13/12" from "2026-12-13". */
export const shortDay = (day: string) => day.split("-").reverse().slice(0, 2).join("/");

/** A long label for a tooltip heading: "domingo, 13 de dezembro" in the language of the page. */
export function longDay(day: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(utcDate(day));
}

export type WeekdayStat = { weekday: number; label: string; views: number; visitors: number; days: number };

/**
 * What a typical day of the week looks like: the average of the views and visitors of every Monday, every Tuesday and so
 * on in the period. Monday first. A weekday with no day in the period (a 7-day series has each once, so only a short
 * series can miss one) is left out.
 */
export function weekdayProfile(series: ReadonlyArray<DayPoint>, locale: string): Array<WeekdayStat> {
  const sums = new Map<number, { views: number; visitors: number; days: number }>();
  for (const point of series) {
    const weekday = (utcDate(point.day).getUTCDay() + 6) % 7; // 0 = Monday
    const sum = sums.get(weekday) ?? { views: 0, visitors: 0, days: 0 };
    sum.views += point.views;
    sum.visitors += point.visitors;
    sum.days += 1;
    sums.set(weekday, sum);
  }
  const name = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  // 2024-01-01 was a Monday: a fixed week to take the names from.
  return [...sums.entries()]
    .sort(([a], [b]) => a - b)
    .map(([weekday, sum]) => ({
      weekday,
      label: name.format(new Date(Date.UTC(2024, 0, 1 + weekday, 12))).replace(".", ""),
      views: Math.round((sum.views / sum.days) * 10) / 10,
      visitors: Math.round((sum.visitors / sum.days) * 10) / 10,
      days: sum.days,
    }));
}

/** The weekday with most views on average, or null when nothing was seen. */
export function bestWeekday(profile: ReadonlyArray<WeekdayStat>): WeekdayStat | null {
  const best = profile.reduce<WeekdayStat | null>((top, item) => (top === null || item.views > top.views ? item : top), null);
  return best && best.views > 0 ? best : null;
}

/** Each item's share of the total, 0..1; all zero when the total is zero. */
export function shares<T extends { count: number }>(items: ReadonlyArray<T>): Array<T & { share: number }> {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  return items.map((item) => ({ ...item, share: total === 0 ? 0 : item.count / total }));
}

export type LcpBand = "good" | "needs" | "poor";

/** The web's own bands for the largest contentful paint: up to 2.5 s is good, up to 4 s needs work, beyond is poor. */
export const LCP_GOOD_MS = 2500;
export const LCP_POOR_MS = 4000;
export const lcpBand = (ms: number): LcpBand => (ms <= LCP_GOOD_MS ? "good" : ms <= LCP_POOR_MS ? "needs" : "poor");

/** Cuts a long name for an axis, keeping the start ("Por que escolhi TanStack para…"). */
export function clip(text: string, max: number) {
  return text.length <= max ? text : `${text.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

/** Percent change against the period before; null when there is nothing to compare with. */
export function change(now: number | null, before: number | null) {
  if (now === null || before === null || before === 0) {return null;}
  return Math.round(((now - before) / before) * 100);
}

export type ChartFormats = {
  /** 1.234 / 1,234 */
  n: (value: number) => string;
  /** One decimal: 20,8 / 20.8 */
  n1: (value: number) => string;
  /** "13/12" / "12/13" (day and month, in the order of the language) */
  day: (day: string) => string;
  /** A time in milliseconds as seconds with a decimal: "2,7 s" */
  seconds: (ms: number) => string;
  /** A tick of a seconds axis: "2,5 s" */
  secondsTick: (value: number) => string;
};

const formats = new Map<string, ChartFormats>();

/** Numbers and dates for the charts, in the language of the page (cached: the same object for the same language). */
export function chartFormats(locale: string): ChartFormats {
  const cached = formats.get(locale);
  if (cached) {return cached;}
  const number = new Intl.NumberFormat(locale);
  const oneDecimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const dayMonth = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", timeZone: "UTC" });
  const made: ChartFormats = {
    n: (value) => number.format(value),
    n1: (value) => oneDecimal.format(value),
    day: (day) => dayMonth.format(utcDate(day)),
    seconds: (ms) => `${oneDecimal.format(ms / 1000)} s`,
    secondsTick: (value) => `${number.format(value)} s`,
  };
  formats.set(locale, made);
  return made;
}
