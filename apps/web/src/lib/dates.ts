import { DEFAULT_LOCALE } from "@/i18n/config";
import type { Locale } from "@/i18n/config";

/** The site's calendar is the author's: Brazil's time zone, so a post published at 22h keeps its own day. */
export const SITE_TZ = "America/Sao_Paulo";

/** The calendar day ("2026-12-05") of an instant in the site's time zone; "" when there is none. */
export function dayOf(value: string | Date | null | undefined) {
  return value ? new Date(value).toLocaleDateString("sv-SE", { timeZone: SITE_TZ }) : "";
}

/** The year and month ({ year: 2026, month: 12 }) it is now in the site's time zone: the server (UTC) and the visitor count the same. */
export function siteNow() {
  const [year, month] = dayOf(new Date()).split("-").map(Number);
  return { year: year!, month: month! };
}

/**
 * How each language writes a day. Month names are written out, not asked of `Intl`: the server (a Worker) and the
 * browser must print the very same words, or the page does not hydrate.
 */
const CALENDAR: Record<Locale, { months: ReadonlyArray<string>; short: (d: number, m: string) => string; long: (d: number, m: string, y: number) => string; yesterday: string; intl: string }> = {
  "pt-BR": {
    months: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
    short: (d, m) => `${d} ${m}`,
    long: (d, m, y) => `${d} ${m} ${y}`,
    yesterday: "ontem",
    intl: "pt-BR",
  },
  "en-US": {
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    short: (d, m) => `${m} ${d}`,
    long: (d, m, y) => `${m} ${d}, ${y}`,
    yesterday: "yesterday",
    intl: "en-US",
  },
  "zh-CN": {
    months: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
    short: (d, m) => `${m}${d}日`,
    long: (d, m, y) => `${y}年${m}${d}日`,
    yesterday: "昨天",
    intl: "zh-CN",
  },
};

/** "2026-12-05" → { day: 5, month: "dez", year: 2026 }; null for anything else. */
function parts(day: string, locale: Locale) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {return null;}
  return { year: Number(match[1]), month: CALENDAR[locale].months[Number(match[2]) - 1]!, day: Number(match[3]) };
}

/** The list date of the design: "5 dez" (pt-BR), "Dec 5", "12月5日". */
export function shortDay(day: string, locale: Locale = DEFAULT_LOCALE) {
  const p = parts(day, locale);
  if (!p) {return "";}
  // The design shows "5 dez"; a post of another year says which, or the list would look out of order.
  return p.year === new Date().getFullYear() ? CALENDAR[locale].short(p.day, p.month) : CALENDAR[locale].long(p.day, p.month, p.year);
}

/** The reading date of the design: "1 dez 2026". */
export function longDay(day: string, locale: Locale = DEFAULT_LOCALE) {
  const p = parts(day, locale);
  return p ? CALENDAR[locale].long(p.day, p.month, p.year) : "";
}

/** "10:42" for today, "ontem", then "3 dez": the way the design dates a message or an edit in a list. */
export function whenShort(value: unknown, locale: Locale = DEFAULT_LOCALE) {
  const date = new Date(value as string);
  const today = new Date();
  if (dayOf(date) === dayOf(today)) {
    return date.toLocaleTimeString(CALENDAR[locale].intl, { hour: "2-digit", minute: "2-digit", timeZone: SITE_TZ });
  }
  const yesterday = new Date(today.getTime() - 86_400_000);
  return dayOf(date) === dayOf(yesterday) ? CALENDAR[locale].yesterday : shortDay(dayOf(date), locale);
}

const formats = new Map<string, Intl.DateTimeFormat>();
const formatter = (key: string, locale: Locale, options: Intl.DateTimeFormatOptions) => {
  const id = `${key}:${locale}`;
  let found = formats.get(id);
  if (!found) {
    found = new Intl.DateTimeFormat(CALENDAR[locale].intl, { ...options, timeZone: SITE_TZ });
    formats.set(id, found);
  }
  return found;
};

/** "5 de dez., 10:42": a version of a post in the history sheet. */
export const versionTime = (date: Date, locale: Locale = DEFAULT_LOCALE) =>
  formatter("version", locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);

/** "5 de dezembro de 2026 10:42": an open message. */
export const messageTime = (date: Date, locale: Locale = DEFAULT_LOCALE) =>
  formatter("message", locale, { dateStyle: "long", timeStyle: "short" }).format(date);
