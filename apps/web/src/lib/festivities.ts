/** The festive backgrounds the author can pick (the settings screen lists them in this order). */
export const FESTIVES = ["natal", "ano-novo", "carnaval", "junina", "halloween", "namorados"] as const;
export type Festive = (typeof FESTIVES)[number];

/** Whether a background mode is one of the festivities. */
export const isFestive = (mode: string): mode is Festive => (FESTIVES as ReadonlyArray<string>).includes(mode);

/** What the picker shows for each festivity, and the colours of the soft glow behind its particles. */
export const FESTIVE_INFO: Record<Festive, { label: string; emoji: string; hint: string; glow: string; sample: string }> = {
  natal: {
    label: "Natal",
    emoji: "🎄",
    hint: "Neve caindo e pisca-pisca no topo. De 1 a 26 de dezembro.",
    glow: "radial-gradient(50% 45% at 12% 0%, rgba(239,68,68,0.14), transparent 72%), radial-gradient(50% 45% at 92% 100%, rgba(34,197,94,0.12), transparent 72%)",
    sample: "[background-image:radial-gradient(60%_70%_at_15%_0%,rgba(239,68,68,0.45),transparent),radial-gradient(60%_70%_at_90%_100%,rgba(34,197,94,0.4),transparent)]",
  },
  "ano-novo": {
    label: "Ano Novo",
    emoji: "🎆",
    hint: "Fogos de artifício estourando. De 27 de dezembro a 2 de janeiro.",
    glow: "radial-gradient(50% 45% at 50% 0%, rgba(250,204,21,0.1), transparent 72%), radial-gradient(40% 40% at 88% 100%, rgba(217,70,239,0.1), transparent 72%)",
    sample: "[background-image:radial-gradient(55%_70%_at_50%_30%,rgba(250,204,21,0.45),transparent),radial-gradient(45%_60%_at_85%_90%,rgba(217,70,239,0.4),transparent)]",
  },
  carnaval: {
    label: "Carnaval",
    emoji: "🎭",
    hint: "Confete e serpentina. Da sexta antes do Carnaval até a Quarta-feira de Cinzas.",
    glow: "radial-gradient(45% 45% at 10% 0%, rgba(168,85,247,0.14), transparent 72%), radial-gradient(45% 45% at 92% 100%, rgba(250,204,21,0.1), transparent 72%)",
    sample: "[background-image:radial-gradient(55%_70%_at_15%_10%,rgba(168,85,247,0.5),transparent),radial-gradient(50%_65%_at_88%_90%,rgba(250,204,21,0.4),transparent)]",
  },
  junina: {
    label: "Festa junina",
    emoji: "🌽",
    hint: "Bandeirinhas e faíscas da fogueira. De 13 de junho a 1º de julho.",
    glow: "radial-gradient(50% 40% at 50% 100%, rgba(249,115,22,0.16), transparent 72%), radial-gradient(40% 40% at 10% 0%, rgba(250,204,21,0.08), transparent 72%)",
    sample: "[background-image:radial-gradient(70%_70%_at_50%_100%,rgba(249,115,22,0.55),transparent),radial-gradient(45%_50%_at_12%_0%,rgba(250,204,21,0.35),transparent)]",
  },
  halloween: {
    label: "Halloween",
    emoji: "🎃",
    hint: "Morcegos, lua e vagalumes. De 24 de outubro a 1º de novembro.",
    glow: "radial-gradient(45% 45% at 88% 0%, rgba(168,85,247,0.16), transparent 72%), radial-gradient(45% 40% at 8% 100%, rgba(249,115,22,0.12), transparent 72%)",
    sample: "[background-image:radial-gradient(55%_70%_at_88%_5%,rgba(168,85,247,0.55),transparent),radial-gradient(50%_60%_at_10%_95%,rgba(249,115,22,0.45),transparent)]",
  },
  namorados: {
    label: "Dia dos Namorados",
    emoji: "💝",
    hint: "Corações subindo devagar. De 5 a 12 de junho.",
    glow: "radial-gradient(50% 45% at 85% 0%, rgba(244,63,94,0.14), transparent 72%), radial-gradient(45% 40% at 8% 100%, rgba(236,72,153,0.1), transparent 72%)",
    sample: "[background-image:radial-gradient(55%_70%_at_85%_10%,rgba(244,63,94,0.5),transparent),radial-gradient(50%_60%_at_10%_95%,rgba(236,72,153,0.4),transparent)]",
  },
};

/** Easter Sunday of a year (the Gregorian computus), as a local date. */
export function easter(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const shift = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

/** The festivity that is on today, or null. The first match wins; the windows do not overlap. */
export function festiveFor(date: Date): Festive | null {
  const today = dayStart(date);
  const month = today.getMonth() + 1;
  const day = today.getDate();
  // Carnaval moves with Easter: from the Friday before Shrove Tuesday to Ash Wednesday (51 to 46 days before).
  const base = easter(today.getFullYear());
  if (today >= shift(base, -51) && today <= shift(base, -46)) {return "carnaval";}
  if (month === 12 && day <= 26) {return "natal";}
  if ((month === 12 && day >= 27) || (month === 1 && day <= 2)) {return "ano-novo";}
  if (month === 6 && day >= 5 && day <= 12) {return "namorados";}
  if ((month === 6 && day >= 13) || (month === 7 && day === 1)) {return "junina";}
  if ((month === 10 && day >= 24) || (month === 11 && day === 1)) {return "halloween";}
  return null;
}
