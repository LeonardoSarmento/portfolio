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

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"] as const;

/** "2026-12-05" → { day: 5, month: "dez", year: 2026 }; null for anything else. */
function parts(day: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {return null;}
  return { year: Number(match[1]), month: MONTHS[Number(match[2]) - 1], day: Number(match[3]) };
}

/** The list date of the design: "5 dez". */
export function shortDay(day: string) {
  const p = parts(day);
  if (!p) {return "";}
  // The design shows "5 dez"; a post of another year says which, or the list would look out of order.
  return p.year === new Date().getFullYear() ? `${p.day} ${p.month}` : `${p.day} ${p.month} ${p.year}`;
}

/** The reading date of the design: "1 dez 2026". */
export function longDay(day: string) {
  const p = parts(day);
  return p ? `${p.day} ${p.month} ${p.year}` : "";
}

/** "10:42" for today, "ontem", then "3 dez": the way the design dates a message or an edit in a list. */
export function whenShort(value: unknown) {
  const date = new Date(value as string);
  const today = new Date();
  if (dayOf(date) === dayOf(today)) {
    return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: SITE_TZ });
  }
  const yesterday = new Date(today.getTime() - 86_400_000);
  return dayOf(date) === dayOf(yesterday) ? "ontem" : shortDay(dayOf(date));
}

/** "5 de dez., 10:42": a version of a post in the history sheet. */
export const versionTime = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: SITE_TZ });

/** "5 de dezembro de 2026 10:42": an open message. */
export const messageTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: SITE_TZ });
