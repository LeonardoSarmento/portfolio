import { areaY, defineChart, lineY } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { useMemo } from "react";

import { COLOR } from "@/components/charts/chart-frame";
import type { DayPoint } from "@/lib/analytics-charts";

/**
 * A trend with no axes, small enough for a card: the shape of the last days. It is decoration: the card around it is a link
 * (no second tab stop, no tooltip squeezed into 96 px), and the numbers are in the card and in the week chart.
 */
export function Sparkline({ series }: { series: ReadonlyArray<DayPoint> }) {
  const definition = useMemo(
    () =>
      defineChart({
        chart: () => ({
          marks: [
            areaY(series, { x: "day", y: "views", fill: COLOR.accent, fillOpacity: 0.2 }),
            lineY(series, { x: "day", y: "views", stroke: COLOR.accent, strokeWidth: 2 }),
          ],
          guides: false,
          margin: { top: 4, right: 4, bottom: 4, left: 4 },
          scales: { x: { scale: () => scalePoint<string>() }, y: { scale: () => scaleLinear().domain([0, Math.max(1, ...series.map((d) => d.views))]) } },
        }),
      }),
    [series],
  );
  return (
    <div className="chart-host h-10 w-24 flex-none" data-testid="sparkline" aria-hidden="true" inert>
      <Chart definition={definition} height={40} initialWidth={96} ariaLabel="" />
    </div>
  );
}
