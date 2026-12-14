import { barX, defineChart, ruleX, text } from "@tanstack/charts";
import type { ChartBuildContext } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { Chart } from "@tanstack/charts/react/tooltip";
import { tooltip } from "@tanstack/charts/tooltip";
import { useMemo } from "react";

import { COLOR, ChartCard, Legend } from "@/components/charts/chart-frame";
import { useI18n } from "@/i18n/react";
import { chartFormats, clip, LCP_GOOD_MS, LCP_POOR_MS, lcpBand } from "@/lib/analytics-charts";
import type { LcpBand } from "@/lib/analytics-charts";

export type LcpRow = { target: string; title: string; lcp: number | null; views: number };

const ROW_HEIGHT = 34;
const COLORS: Record<LcpBand, string> = { good: COLOR.good, needs: COLOR.needs, poor: COLOR.poor };

/** How fast each screen paints its main content, against the web's own limits (2.5 s and 4 s). Answers "where is the site slow?". */
export function LcpChart({ rows }: { rows: ReadonlyArray<LcpRow> }) {
  const { t, locale } = useI18n();
  const fmt = chartFormats(locale);
  const measured = useMemo(
    () => rows.filter((r): r is LcpRow & { lcp: number } => r.lcp !== null).map((r) => ({ ...r, seconds: r.lcp / 1000, band: lcpBand(r.lcp) })).sort((a, b) => b.lcp - a.lcp).slice(0, 8),
    [rows],
  );
  const definition = useMemo(
    () =>
      defineChart(defineChart({ chart: ({ width }: ChartBuildContext) => {
          const data = measured;
          const names = new Map(measured.map((r) => [r.target, clip(r.title, width < 460 ? 16 : 28)]));
          const limit = Math.max(LCP_POOR_MS / 1000 + 0.5, ...data.map((d) => d.seconds * 1.25));
          return {
            marks: [
              barX(data, { x: "seconds", y: "target", key: "target", fill: (d: (typeof data)[number]) => COLORS[d.band], fillOpacity: 0.85, inset: 4, radius: 5 }),
              text(data, { x: "seconds", y: "target", text: (d: (typeof data)[number]) => fmt.seconds(d.lcp), anchor: "start", dx: 6, fontSize: 11, fontWeight: 600 }),
              ruleX([LCP_GOOD_MS / 1000, LCP_POOR_MS / 1000], { stroke: "currentColor", strokeOpacity: 0.45, strokeDasharray: "4 4" }),
            ],
            scales: {
              x: { scale: scaleLinear().domain([0, limit]), axis: { ticks: { values: [0, 1, 2.5, 4, ...(limit > 6 ? [Math.round(limit)] : [])], format: fmt.secondsTick } } },
              y: { scale: () => scaleBand<string>().padding(0.1), axis: { line: false, ticks: { size: 0, format: (target: string) => names.get(target) ?? target } } },
            },
          };
        } }), {
    focus: "nearest-y",
          tooltip: {
            use: tooltip,
            content: (points) => {
              const d = points[0]?.datum as ((typeof measured)[number] | undefined);
              if (!d) {return { rows: [] };}
              return {
                title: d.title,
                rows: [
                  { label: t("analytics.colLoaded"), value: fmt.seconds(d.lcp), color: COLORS[d.band], active: true },
                  { label: t("analytics.lcpVerdict"), value: t(`analytics.lcp_${d.band}`) },
                  { label: t("analytics.kpiViews"), value: fmt.n(d.views), color: COLOR.views },
                ],
              };
            },
          }
  }),
    [measured, t, fmt],
  );
  if (measured.length === 0) {return null;}
  const good = measured.filter((m) => m.band === "good").length;
  return (
    <ChartCard
      title={t("analytics.chartLcpTitle")}
      hint={t("analytics.chartLcpHint")}
      legend={<Legend items={[{ label: t("analytics.lcp_good"), color: COLOR.good }, { label: t("analytics.lcp_needs"), color: COLOR.needs }, { label: t("analytics.lcp_poor"), color: COLOR.poor }]} />}
      takeaway={t("analytics.takeawayLcp", good, measured.length)}
    >
      <Chart definition={definition} height={measured.length * ROW_HEIGHT + 44} initialWidth={420} ariaLabel={t("analytics.chartLcpTitle")} ariaDescription={t("analytics.chartLcpHint")} />
    </ChartCard>
  );
}
