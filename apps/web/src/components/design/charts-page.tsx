import { useMemo, useState } from "react";

import { AudienceChart } from "@/components/charts/audience-chart";
import { DayBars } from "@/components/charts/day-bars";
import { DevicesChart } from "@/components/charts/devices-chart";
import { LcpChart } from "@/components/charts/lcp-chart";
import { ReadingChart } from "@/components/charts/reading-chart";
import { Sparkline } from "@/components/charts/sparkline";
import { WeekdayChart } from "@/components/charts/weekday-chart";
import type { DayPoint } from "@/lib/analytics-charts";

type Case = "normal" | "empty" | "single" | "spike";

const DAYS: Record<string, number> = { "7": 7, "30": 30, "90": 90 };

/** A series that looks like a real one (weekends quieter, one good day), and the odd cases a chart must survive. */
function makeSeries(days: number, kind: Case): Array<DayPoint> {
  const end = Date.UTC(2026, 11, 13);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(end - (days - 1 - i) * 86_400_000);
    const day = date.toISOString().slice(0, 10);
    if (kind === "empty") {return { day, views: 0, visitors: 0 };}
    if (kind === "single") {return { day, views: i === days - 1 ? 3 : 0, visitors: i === days - 1 ? 2 : 0 };}
    const weekend = [0, 6].includes(date.getUTCDay());
    const base = weekend ? 6 : 18;
    const wave = Math.round(Math.sin(i / 2.3) * 5 + (i % 5));
    const views = Math.max(0, base + wave + (kind === "spike" && i === Math.floor(days * 0.7) ? 420 : 0));
    return { day, views, visitors: Math.max(0, Math.round(views * 0.55)) };
  });
}

const READING = [
  { target: "a", title: "Por que escolhi TanStack para o novo portfólio", views: 120, avgSeconds: 190, readRate: 0.62 },
  { target: "b", title: "Múltiplas chaves SSH no PC", views: 84, avgSeconds: 240, readRate: 0.48 },
  { target: "c", title: "Configurando i18n", views: 61, avgSeconds: 75, readRate: 0.31 },
  { target: "d", title: "Olá, mundo — bem-vindo ao meu portfólio, um título realmente comprido para testar o corte", views: 40, avgSeconds: 35, readRate: 0.12 },
  { target: "e", title: "Sudoku", views: 9, avgSeconds: 20, readRate: 0 },
];
const LCP = [
  { target: "/", title: "Início", lcp: 1800, views: 300 },
  { target: "/posts", title: "Posts", lcp: 2700, views: 210 },
  { target: "/projetos", title: "Projetos", lcp: 5200, views: 90 },
  { target: "/contato", title: "Contato", lcp: 2100, views: 40 },
  { target: "/curriculo", title: "Currículo", lcp: null, views: 5 },
];

/** Every analytics chart with made-up numbers, in the width of the window: where the charts are checked at 390 px and at 1280 px. */
export function ChartsPage() {
  const [days, setDays] = useState("30");
  const [kind, setKind] = useState<Case>("normal");
  const series = useMemo(() => makeSeries(DAYS[days] ?? 30, kind), [days, kind]);
  const empty = kind === "empty";
  return (
    <main className="font-ui mx-auto flex max-w-[1200px] flex-col gap-6 px-5 py-8 text-sm">
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="font-display m-0 flex-1 text-2xl font-extrabold">Design · gráficos</h1>
        <label className="text-dim flex items-center gap-2">Dias
          <select value={days} onChange={(e) => setDays(e.target.value)} className="bg-card border-line-2 rounded-lg border px-2 py-1" data-testid="days">
            {Object.keys(DAYS).map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label className="text-dim flex items-center gap-2">Caso
          <select value={kind} onChange={(e) => setKind(e.target.value as Case)} className="bg-card border-line-2 rounded-lg border px-2 py-1" data-testid="kind">
            <option value="normal">normal</option><option value="spike">um dia muito alto</option><option value="single">um único dia</option><option value="empty">vazio</option>
          </select>
        </label>
      </header>
      <h2 className="sr-only">Gráficos</h2>
      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <AudienceChart series={series} takeaway="Texto de leitura do gráfico." />
        <WeekdayChart series={series} />
      </div>
      <div className="border-line bg-card flex items-center gap-4 rounded-2xl border p-4">
        <Sparkline series={series.slice(-7)} />
        <div className="min-w-0 flex-1"><DayBars series={series.slice(-7)} label="Semana" /></div>
      </div>
      <DevicesChart devices={empty ? [] : [{ name: "mobile", count: 180 }, { name: "desktop", count: 120 }]} />
      <div className="grid gap-5 xl:grid-cols-3">
        <ReadingChart title="Quem leu até o fim: posts" hint="A parcela das visitas que rolou a página até 75%." rows={empty ? [] : READING} />
        <ReadingChart title="Quem leu até o fim: projetos" hint="A parcela das visitas que rolou a página até 75%." rows={empty ? [] : READING.slice(0, 2)} />
        <LcpChart rows={empty ? [] : LCP} />
      </div>
    </main>
  );
}
