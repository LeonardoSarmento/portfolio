import { barY, defineChart } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { Chart } from "@tanstack/charts/react/tooltip";
import { tooltip } from "@tanstack/charts/tooltip";
import { useMemo } from "react";

import { COLOR, ChartCard } from "@/components/charts/chart-frame";
import { useI18n } from "@/i18n/react";
import { bestWeekday, chartFormats, weekdayProfile } from "@/lib/analytics-charts";
import type { DayPoint, WeekdayStat } from "@/lib/analytics-charts";

/** The typical week: average views for each weekday, the best one in the accent color. Answers "when do people come?". */
export function WeekdayChart({ series }: { series: ReadonlyArray<DayPoint> }) {
  const { t, locale } = useI18n();
  const fmt = chartFormats(locale);
  const one = fmt.n1;
  const profile = useMemo(() => weekdayProfile(series, locale), [series, locale]);
  const best = bestWeekday(profile);
  const definition = useMemo(
    () =>
      defineChart(
        {
          marks: [barY(profile, { x: "label", y: "views", fill: (d: WeekdayStat) => (best && d.weekday === best.weekday ? COLOR.accent : COLOR.views), fillOpacity: 0.85, inset: 3, radius: 5 })],
          scales: {
            x: { scale: () => scaleBand<string>().padding(0.2), axis: { line: false, ticks: { size: 0 } } },
            y: { scale: scaleLinear, nice: true, grid: { strokeOpacity: 0.18, strokeDasharray: "3 4" }, axis: { ticks: { count: 4, format: one } } },
          },
        },
        {
          focus: "nearest-x",
          tooltip: {
            use: tooltip,
            content: (points) => {
              const d = points[0]?.datum as WeekdayStat | undefined;
              if (!d) {return { rows: [] };}
              return {
                title: d.label,
                rows: [
                  { label: t("analytics.weekdayAvgViews"), value: one(d.views), color: COLOR.views, active: true },
                  { label: t("analytics.weekdayAvgVisitors"), value: one(d.visitors), color: COLOR.visitors },
                  { label: t("analytics.weekdayBasedOn", d.days), value: "", active: false },
                ],
              };
            },
          },
        },
      ),
    // The names come from `profile` (already in the page's language).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profile, best?.weekday, locale, fmt],
  );
  return (
    <ChartCard
      title={t("analytics.chartWeekdayTitle")}
      hint={t("analytics.chartWeekdayHint")}
      takeaway={best ? t("analytics.takeawayWeekday", best.label, one(best.views)) : t("analytics.takeawayNoData")}
    >
      {best ? <Chart definition={definition} height={220} initialWidth={420} ariaLabel={t("analytics.chartWeekdayTitle")} ariaDescription={t("analytics.chartWeekdayHint")} /> : <p className="text-faint m-0 py-10 text-center text-[13px]">{t("analytics.noData")}</p>}
    </ChartCard>
  );
}
