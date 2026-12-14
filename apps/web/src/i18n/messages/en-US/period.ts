import type { Messages } from "../pt-BR";

export const period: Messages["period"] = {
  last24: "Last 24 h",
  last7: "Last 7 days",
  last30: "Last 30 days",
  last90: "Last 90 days",
  from: (day) => `From ${day}`,
  until: (day) => `Until ${day}`,
  anyDate: "Any date",
  title: "Publication period",
  shortcuts: "Period shortcuts",
  inclusive: (range) => `${range} · both days included`,
  pickDates: "Pick the start date and the end date.",
  apply: "Apply period",
  clear: "Clear period",
  label: "Period",
  invalid: "The “From” date is after the “Until” date. Adjust the period; no post shows up meanwhile.",
};
