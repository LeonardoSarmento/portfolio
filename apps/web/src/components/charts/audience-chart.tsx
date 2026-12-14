import { areaY, defineChart, dot, lineY } from "@tanstack/charts";
import type { ChartBuildContext } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react/tooltip";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { tooltip } from "@tanstack/charts/tooltip";
import { useMemo } from "react";

import { COLOR, ChartCard, Legend } from "@/components/charts/chart-frame";
import { useI18n } from "@/i18n/react";
import { chartFormats, longDay } from "@/lib/analytics-charts";
import type { DayPoint } from "@/lib/analytics-charts";

type Row = { day: string; metric: "views" | "visitors"; value: number };

/** One row per day and measure: the shape a chart with two series reads. */
const toRows = (series: ReadonlyArray<DayPoint>): Array<Row> =>
  series.flatMap((d) => [
    { day: d.day, metric: "views" as const, value: d.views },
    { day: d.day, metric: "visitors" as const, value: d.visitors },
  ]);

/**
 * Views and visitors per day as two lines over a soft area. Hovering (or touching, or arrowing through) a day shows both
 * numbers together; the labels on the axis thin out on their own as the width shrinks.
 */
export function AudienceChart({ series, takeaway }: { series: ReadonlyArray<DayPoint>; takeaway?: string }) {
  const { t, locale } = useI18n();
  const fmt = chartFormats(locale);
  const labels = { views: t("analytics.kpiViews"), visitors: t("analytics.kpiVisitors") };
  const definition = useMemo(() => {
    const rows = toRows(series);
    const byDay = new Map(series.map((d) => [d.day, d]));
    const views = rows.filter((r) => r.metric === "views");
    const visitors = rows.filter((r) => r.metric === "visitors");
    return defineChart(defineChart({ chart: ({ width }: ChartBuildContext) => ({
        marks: [
          areaY(views, { x: "day", y: "value", fill: COLOR.views, fillOpacity: 0.12 }),
          areaY(visitors, { x: "day", y: "value", fill: COLOR.visitors, fillOpacity: 0.18 }),
          lineY(views, { x: "day", y: "value", stroke: COLOR.views, strokeWidth: 2 }),
          lineY(visitors, { x: "day", y: "value", stroke: COLOR.visitors, strokeWidth: 2 }),
          // A short series (a week, or a single day) shows its points too; a long one would be a string of dots.
          ...(views.length <= 14 ? [dot(views, { x: "day", y: "value", fill: COLOR.views, r: 3 }), dot(visitors, { x: "day", y: "value", fill: COLOR.visitors, r: 3 })] : []),
        ],
        scales: {
          x: {
            scale: () => scalePoint<string>().padding(0.02),
            axis: { ticks: { format: fmt.day }, tickLabels: { thin: { minGap: width < 480 ? 14 : 8, priority: "ends" as const } } },
          },
          y: { scale: scaleLinear, nice: true, grid: { strokeOpacity: 0.18, strokeDasharray: "3 4" }, axis: { ticks: { count: 4, format: (v: number) => fmt.n(v) } } },
        },
      }) }), {
    focus: "group-x",
        tooltip: {
          use: tooltip,
          // One row per measure (the areas and the lines both focus), the day as a long heading.
          content: (points) => {
            // The numbers come from the day itself, not from whichever of the four marks the pointer is nearest to.
            const day = String(points[0]?.xValue ?? "");
            const d = byDay.get(day);
            if (!d) {return { rows: [] };}
            return {
              title: longDay(day, locale),
              rows: [
                { label: labels.views, value: fmt.n(d.views), color: COLOR.views },
                { label: labels.visitors, value: fmt.n(d.visitors), color: COLOR.visitors },
                ...(d.visitors > 0 ? [{ label: t("analytics.viewsPerVisitor"), value: fmt.n1(d.views / d.visitors), active: false }] : []),
              ],
            };
          },
        }
  });
    // `labels` and `t` change with the language only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, locale, fmt]);

  return (
    <ChartCard
      title={t("analytics.chartAudienceTitle")}
      hint={t("analytics.chartAudienceHint")}
      takeaway={takeaway}
      legend={<Legend items={[{ label: labels.views, color: COLOR.views }, { label: labels.visitors, color: COLOR.visitors }]} />}
    >
      {series.every((d) => d.views === 0) ? <p className="text-faint m-0 py-10 text-center text-[13px]">{t("analytics.noData")}</p> : <div data-testid="series" data-days={series.length}><Chart definition={definition} height={260} initialWidth={720} ariaLabel={t("analytics.chartAudienceTitle")} ariaDescription={t("analytics.chartAudienceHint")} /></div>}
    </ChartCard>
  );
}
