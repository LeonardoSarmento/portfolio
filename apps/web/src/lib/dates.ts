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
