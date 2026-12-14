import { barY, defineChart } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { Chart } from "@tanstack/charts/react/tooltip";
import { tooltip } from "@tanstack/charts/tooltip";
import { useMemo } from "react";

import { COLOR } from "@/components/charts/chart-frame";
import { useI18n } from "@/i18n/react";
import { chartFormats, longDay } from "@/lib/analytics-charts";
import type { DayPoint } from "@/lib/analytics-charts";

/** The last days as columns, with the weekday under each: "how was my week?" at a glance, in the dashboard. */
export function DayBars({ series, label }: { series: ReadonlyArray<DayPoint>; label: string }) {
  const { t, locale } = useI18n();
  const fmt = chartFormats(locale);
  const definition = useMemo(() => {
    const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
    const name = (day: string) => weekday.format(new Date(`${day}T12:00:00Z`)).replace(".", "");
    return defineChart(
      defineChart({
        chart: () => ({
          marks: [barY(series, { x: "day", y: "views", fill: COLOR.accent, fillOpacity: 0.85, inset: 3, radius: 6 })],
          scales: {
            x: { scale: () => scaleBand<string>().padding(0.15), axis: { line: false, ticks: { size: 0, format: name } } },
            y: { scale: scaleLinear, nice: true, grid: { strokeOpacity: 0.16, strokeDasharray: "3 4" }, axis: { ticks: { count: 3, format: (v: number) => fmt.n(v) } } },
          },
        }),
      }),
      {
        focus: "nearest-x",
        tooltip: {
          use: tooltip,
          content: (points) => {
            const d = points[0]?.datum as DayPoint | undefined;
            if (!d) {return { rows: [] };}
            return {
              title: longDay(d.day, locale),
              rows: [
                { label: t("analytics.kpiViews"), value: fmt.n(d.views), color: COLOR.accent, active: true },
                { label: t("analytics.kpiVisitors"), value: fmt.n(d.visitors), color: COLOR.visitors },
              ],
            };
          },
        },
      },
    );
  }, [series, locale, t, fmt]);
  return (
    <div className="chart-host min-w-0 px-3 pt-3" data-testid="week-chart" data-days={series.length}>
      <Chart definition={definition} height={170} initialWidth={560} ariaLabel={label} />
    </div>
  );
}
