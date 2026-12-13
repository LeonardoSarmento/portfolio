import type { Messages } from "../pt-BR";

export const period: Messages["period"] = {
  last24: "最近 24 小时",
  last7: "最近 7 天",
  last30: "最近 30 天",
  last90: "最近 90 天",
  from: (day) => `自 ${day} 起`,
  until: (day) => `截至 ${day}`,
  anyDate: "任意日期",
  title: "发布时间段",
  shortcuts: "快捷时间段",
  inclusive: (range) => `${range} · 含首尾两天`,
  pickDates: "请选择开始日期和结束日期。",
  apply: "应用时间段",
  clear: "清除时间段",
  label: "时间段",
  invalid: "“开始”日期晚于“结束”日期。请调整时间段；在此之前不会显示任何文章。",
};
