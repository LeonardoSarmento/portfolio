import { barX, defineChart, text } from "@tanstack/charts";
import type { ChartBuildContext } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { Chart } from "@tanstack/charts/react/tooltip";
import { tooltip } from "@tanstack/charts/tooltip";
import { useMemo } from "react";

import { COLOR, ChartCard } from "@/components/charts/chart-frame";
import { useI18n } from "@/i18n/react";
import { duration, percent } from "@/lib/analytics-admin";
import { chartFormats, clip } from "@/lib/analytics-charts";

export type ReadingRow = { target: string; title: string; views: number; avgSeconds: number | null; readRate: number };

const ROW_HEIGHT = 34;

/** How far readers get: the share of readers who reached the end, post by post, best first. Answers "what is finished, and what is dropped?". */
export function ReadingChart({ rows, title, hint }: { rows: ReadonlyArray<ReadingRow>; title: string; hint: string }) {
  const { t, locale } = useI18n();
  const fmt = chartFormats(locale);
  const top = useMemo(() => [...rows].filter((r) => r.views > 0).sort((a, b) => b.readRate - a.readRate || b.views - a.views).slice(0, 8), [rows]);
  const definition = useMemo(
    () =>
      defineChart(defineChart({ chart: ({ width }: ChartBuildContext) => {
          const data = top;
          const names = new Map(top.map((r) => [r.target, clip(r.title, width < 460 ? 20 : 34)]));
          return {
            marks: [barX(data, { x: "readRate", y: "target", key: "target", fill: COLOR.accent, fillOpacity: 0.85, inset: 4, radius: 5 }), text(data, { x: "readRate", y: "target", text: (d: (typeof data)[number]) => percent(d.readRate), anchor: "start", dx: 6, fontSize: 11, fontWeight: 600 })],
            scales: {
              x: { scale: scaleLinear().domain([0, 1.12]), grid: { strokeOpacity: 0.18, strokeDasharray: "3 4" }, axis: { ticks: { count: width < 460 ? 3 : 5, format: (v: number) => percent(v) } } },
              y: { scale: () => scaleBand<string>().padding(0.1), axis: { line: false, ticks: { size: 0, format: (target: string) => names.get(target) ?? target } } },
            },
          };
        } }), {
    focus: "nearest-y",
          tooltip: {
            use: tooltip,
            content: (points) => {
              const d = points[0]?.datum as ReadingRow | undefined;
              if (!d) {return { rows: [] };}
              return {
                title: d.title,
                rows: [
                  { label: t("analytics.colRead"), value: percent(d.readRate), color: COLOR.accent, active: true },
                  { label: t("analytics.kpiViews"), value: fmt.n(d.views), color: COLOR.views },
                  { label: t("analytics.colTime"), value: duration(d.avgSeconds) },
                ],
              };
            },
          }
  }),
    [top, t, fmt],
  );
  if (top.length === 0) {return null;}
  const best = top[0]!;
  return (
    <ChartCard title={title} hint={hint} takeaway={best.readRate > 0 ? t("analytics.takeawayReading", clip(best.title, 40), percent(best.readRate)) : t("analytics.takeawayReadingNone")}>
      <Chart definition={definition} height={top.length * ROW_HEIGHT + 44} initialWidth={420} ariaLabel={title} ariaDescription={hint} />
    </ChartCard>
  );
}
