import type { ReactNode } from "react";

/** The card every analytics chart sits in: a title, what it answers, the chart, and a line that says what to read from it. */
export function ChartCard({ title, hint, takeaway, legend, children, className = "" }: { title: string; hint?: string; takeaway?: ReactNode; legend?: ReactNode; children: ReactNode; className?: string }) {
  return (
    // min-w-0: a grid or flex child must be allowed to shrink, or the chart cannot follow the width of a phone.
    <section aria-label={title} className={`chart-host border-line bg-card flex min-w-0 flex-col gap-3 rounded-2xl border p-5 ${className}`}>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-1">
        <div className="min-w-0 flex-1 basis-48">
          <h3 className="m-0 text-[15px] font-semibold">{title}</h3>
          {hint ? <p className="text-dim m-0 mt-1 text-xs leading-relaxed">{hint}</p> : null}
        </div>
        {legend}
      </div>
      <div className="min-w-0">{children}</div>
      {takeaway ? <p className="text-soft border-line m-0 border-t pt-3 text-[13px] leading-relaxed">{takeaway}</p> : null}
    </section>
  );
}

/** A color key for the series of a chart, as plain text beside the chart (it reads on a phone and to a screen reader). */
export function Legend({ items }: { items: ReadonlyArray<{ label: string; color: string }> }) {
  return (
    <ul className="text-dim m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0 text-xs">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <i className="inline-block size-2.5 rounded-sm" style={{ background: item.color }} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** The CSS variables that carry the palette (index.css), by meaning. */
export const COLOR = {
  views: "var(--ts-chart-2)",
  visitors: "var(--ts-chart-1)",
  accent: "var(--ts-chart-1)",
  good: "var(--chart-good)",
  needs: "var(--chart-needs)",
  poor: "var(--chart-poor)",
  mobile: "var(--ts-chart-1)",
  desktop: "var(--ts-chart-2)",
} as const;
