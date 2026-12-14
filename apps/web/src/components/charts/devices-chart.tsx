import { defineChart } from "@tanstack/charts";
import { pie, polar, radialArc } from "@tanstack/charts/polar";
import { Chart } from "@tanstack/charts/react/tooltip";
import { tooltip } from "@tanstack/charts/tooltip";
import { useMemo } from "react";

import { COLOR, ChartCard } from "@/components/charts/chart-frame";
import { useI18n } from "@/i18n/react";
import { percent } from "@/lib/analytics-admin";
import { chartFormats, shares } from "@/lib/analytics-charts";

type Device = { name: string; count: number };

/** Mobile against desktop as a ring, with the numbers beside it (a ring alone is hard to read on a phone). */
export function DevicesChart({ devices }: { devices: ReadonlyArray<Device> }) {
  const { t, locale } = useI18n();
  const fmt = chartFormats(locale);
  const rows = useMemo(
    () => shares(devices).map((d) => ({ ...d, label: d.name === "mobile" ? t("analytics.mobile") : t("analytics.desktop") })),
    [devices, t],
  );
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const lead = [...rows].sort((a, b) => b.count - a.count)[0];
  const definition = useMemo(() => {
    const slices = pie(rows, { value: "count" });
    return defineChart(
      {
        marks: [polar({ inset: 6, radiusRatio: 0.95, marks: [radialArc(slices, { innerRadius: ({ radius }) => radius * 0.62, cornerRadius: 5, color: "name", key: "name" })], scales: { angle: null, radius: null } })],
        scales: { x: null, y: null },
        color: { domain: ["mobile", "desktop"], range: [COLOR.mobile, COLOR.desktop] },
      },
      {
        tooltip: {
          use: tooltip,
          content: (points) => {
            const d = (points[0]?.datum as { data?: (typeof rows)[number] } | undefined)?.data ?? (points[0]?.datum as (typeof rows)[number] | undefined);
            if (!d) {return { rows: [] };}
            return { title: d.label, rows: [{ label: t("analytics.sessionsShort"), value: fmt.n(d.count), color: d.name === "mobile" ? COLOR.mobile : COLOR.desktop, active: true }, { label: t("analytics.share"), value: percent(d.share) }] };
          },
        },
      },
    );
  }, [rows, t, fmt]);
  return (
    <ChartCard
      title={t("analytics.chartDevicesTitle")}
      hint={t("analytics.chartDevicesHint")}
      takeaway={lead && total > 0 ? t("analytics.takeawayDevice", lead.label.toLowerCase(), percent(lead.share)) : t("analytics.takeawayNoData")}
    >
      {total === 0 ? (
        <p className="text-faint m-0 text-[13px]">{t("analytics.noData")}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <div className="w-40 flex-none">
            <Chart definition={definition} height={160} width={160} initialWidth={160} ariaLabel={t("analytics.chartDevicesTitle")} />
          </div>
          <ul className="m-0 flex min-w-40 flex-1 list-none flex-col gap-3 p-0">
            {rows.map((d) => (
              <li key={d.name} className="flex items-center gap-3 text-[13px]">
                <i className="size-3 flex-none rounded-sm" style={{ background: d.name === "mobile" ? COLOR.mobile : COLOR.desktop }} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{d.label}</span>
                <b className="tabular-nums">{percent(d.share)}</b>
                <span className="text-faint w-10 text-right text-xs tabular-nums">{fmt.n(d.count)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}
