import { Link, getRouteApi } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { PageHeader } from "@/components/layout/page-header";
import { PathIcon } from "@/components/ui/path-icon";
import {
  ACTION_NAMES,
  CONVERSION_NAMES,
  PAGE_NAMES,
  duration,
  nf,
  pageLabel,
  parseDays,
  percent,
  rangeLabel,
  seconds1,
  useOverview,
  useTitles,
} from "@/lib/analytics-admin";
import type { Days } from "@/lib/analytics-admin";

type Data = ReturnType<typeof useOverview>["data"];
type Stats = Data["posts"][number];

const route = getRouteApi("/_auth/analytics");
const card = "border-line bg-card rounded-2xl border";

const ICONS = {
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  people: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  goal: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  pages: "M6 3h9l4 4v14H6zM14 3v5h5",
  door: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9",
} as const;

/** The author's numbers: how the posts, projects and screens are being read (ADR 0040). */
export function AnalyticsView() {
  const days = parseDays(route.useSearch().dias);
  const { data } = useOverview(days);
  const titles = useTitles();
  const empty = data.totals.views === 0;
  const { totals, previous, sessions } = data;
  const vs = `em relação aos ${days} dias anteriores`;

  return (
    <div className="font-ui relative isolate min-h-full text-sm">
      <AmbientBackground />
      <PageHeader trail={[{ label: "Painel", to: "/dashboard" }, { label: "Análises" }]} meta={<span>sem cookies · suas visitas não contam</span>} />
      <div className="flex max-w-[1360px] flex-col gap-10 px-5 py-8 md:px-12">
        <header className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1 basis-72">
            <h1 className="font-display m-0 mb-2 text-[32px] leading-tight font-extrabold">Análises</h1>
            <p className="text-dim m-0 max-w-[62ch]">
              Como as pessoas usam o seu site: o que leem, por onde passam e de onde chegam. <span className="text-soft">{rangeLabel(data.series)}</span>
            </p>
          </div>
          <RangeTabs days={days} />
        </header>

        {empty ? <Empty /> : null}

        <Section title="Visão geral" hint="O resumo do período, com a variação em relação ao período anterior de mesma duração.">
          <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi icon={ICONS.eye} name="Visualizações" value={nf.format(totals.views)} test="views" delta={change(totals.views, previous.views)} vs={vs}
              hint="Quantas vezes uma página do site foi aberta. Reabrir ou voltar à mesma página conta de novo." />
            <Kpi icon={ICONS.people} name="Visitantes" value={nf.format(totals.visitors)} test="visitors" delta={change(totals.visitors, previous.visitors)} vs={vs}
              hint="Pessoas diferentes por dia. Quem volta em outro dia é contado de novo: não seguimos ninguém entre dias." />
            <Kpi icon={ICONS.clock} name="Tempo médio na página" value={duration(totals.avgSeconds)} test="time" delta={change(totals.avgSeconds, previous.avgSeconds)} vs={vs}
              hint="Tempo com a aba à vista, por página. Menos de 3 segundos não é contado." />
            <Kpi icon={ICONS.goal} name="Conversões" value={nf.format(totals.conversions)} test="conversions" delta={change(totals.conversions, previous.conversions)} vs={vs}
              hint="Ações que importam: mensagem enviada pelo contato e download de arquivos, como o currículo." />
          </ul>
        </Section>

        <Section title="Audiência ao longo do tempo" hint="Cada barra é um dia (no horário de São Paulo). Passe o mouse para ver os números do dia.">
          <Series series={data.series} />
        </Section>

        <Section title="Sessões" hint="Uma sessão é uma visita inteira: da primeira página até a pessoa ir embora (ou ficar 30 minutos parada).">
          <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4" aria-label="Sessões">
            <Kpi small icon={ICONS.layers} name="Sessões" value={nf.format(sessions.total)} test="sessions" hint="Visitas completas ao site." />
            <Kpi small icon={ICONS.pages} name="Páginas por sessão" value={sessions.avgPages === null ? "–" : String(sessions.avgPages).replace(".", ",")} test="pages-per-session" hint="Quantas páginas, em média, cada visita abre. Mais é mais exploração." />
            <Kpi small icon={ICONS.clock} name="Duração da sessão" value={duration(sessions.avgSeconds)} test="session-time" hint="Tempo total, em média, que cada visita passa no site." />
            <Kpi small icon={ICONS.door} name="Saíram na 1ª página" value={sessions.bounceRate === null ? "–" : percent(sessions.bounceRate)} test="bounce" hint="Visitas que abriram uma página só e foram embora. Em post é normal: a pessoa leu e pronto." />
          </ul>
        </Section>

        <Section title="Conteúdo" hint="O que está sendo lido. Clique no nome para abrir.">
          <div className="grid gap-5 xl:grid-cols-2">
            <Table title="Posts" rows={data.posts} name={(slug) => titles.posts?.get(slug) ?? slug} href={(slug) => ({ to: "/posts/$slug" as const, params: { slug } })} reading
              note="“Leram até o fim” é a parte das visitas que chegou a 75% do texto." />
            <Table title="Projetos" rows={data.projects} name={(slug) => titles.projects?.get(slug) ?? slug} href={(slug) => ({ to: "/projetos/$slug" as const, params: { slug } })} reading
              note="“Saídas” são cliques em links para fora do site, como a demonstração e o código." />
          </div>
          <Table title="Telas" rows={data.pages} name={(path) => PAGE_NAMES[path] ?? path} lcp
            note="“Carregou em” é o tempo até o maior elemento aparecer: até 2,5 s é bom, até 4 s pede atenção e acima disso está lento." />
        </Section>

        <Section title="Navegação" hint="Como as pessoas se movem pelo site e o que usam pelo caminho.">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <Ranking title="Onde a visita começa" hint="A primeira página de cada sessão: a porta de entrada." rows={data.entries.map((r) => ({ ...r, name: pageLabel(r.name, titles) }))} empty="Sem sessões." />
            <Ranking title="Onde a visita termina" hint="A última página de cada sessão. Se for um post, a pessoa leu e foi embora." rows={data.exits.map((r) => ({ ...r, name: pageLabel(r.name, titles) }))} empty="Sem sessões." />
            <Ranking title="Caminhos mais seguidos" hint="De qual página para qual as pessoas foram, dentro do site." rows={data.flows.map((f) => ({ name: `${pageLabel(f.from, titles)} → ${pageLabel(f.to, titles)}`, count: f.count }))} empty="Ninguém trocou de tela ainda." />
            <Ranking title="O que usam" hint="Busca, contato, sumário, filtros e anexos: o que as pessoas abrem além de ler." rows={data.actions.map((a) => ({ ...a, name: ACTION_NAMES[a.name] ?? a.name }))} empty="Nenhuma interação ainda." />
          </div>
        </Section>

        <Section title="Origem e resultado" hint="De onde as visitas chegam, para onde saem e o que fazem de importante.">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <Ranking title="De onde vêm" hint="O site de origem (ou o parâmetro utm_source do link). “direto” é quem digitou o endereço ou veio de um app." rows={data.referrers} empty="Sem visitas de origem conhecida." />
            <Ranking title="Para onde saem" hint="Links para fora do site que foram clicados." rows={data.outbound} empty="Ninguém saiu por um link ainda." />
            <Ranking title="Conversões" hint="Mensagens enviadas e downloads." rows={data.conversions.map((c) => ({ ...c, name: CONVERSION_NAMES[c.name] ?? c.name }))} empty="Nenhuma ainda." />
            <Ranking title="Aparelho" hint="Celular ou computador, pela largura da tela." rows={data.devices.map((d) => ({ ...d, name: d.name === "mobile" ? "Celular" : "Computador" }))} empty="Sem dados." />
          </div>
        </Section>

        <Glossary />
      </div>
    </div>
  );
}

/** Percent change against the period before; null when there is nothing to compare with. */
function change(now: number | null, before: number | null) {
  if (now === null || before === null || before === 0) {return null;}
  return Math.round(((now - before) / before) * 100);
}

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <div>
        <h2 className="font-display m-0 text-lg font-extrabold">{title}</h2>
        <p className="text-dim m-0 mt-0.5 max-w-[78ch] text-[13px]">{hint}</p>
      </div>
      {children}
    </section>
  );
}

function RangeTabs({ days }: { days: Days }) {
  return (
    <nav aria-label="Período" className="border-line-2 bg-card flex gap-0.5 rounded-xl border p-1">
      {([7, 30, 90] as const).map((n) => (
        <Link
          key={n}
          to="/analytics"
          search={n === 30 ? {} : { dias: n }}
          aria-current={days === n ? "page" : undefined}
          className={`inline-flex h-8 items-center rounded-lg px-3.5 text-[13px] ${days === n ? "bg-cta font-semibold text-white" : "text-dim hover:[@media(hover:hover)]:text-foreground"}`}
        >
          {n} dias
        </Link>
      ))}
    </nav>
  );
}

function Empty() {
  return (
    <div className={`${card} flex items-center gap-4 p-6`}>
      <span className="bg-line text-dim flex size-11 flex-none items-center justify-center rounded-xl"><PathIcon d={ICONS.eye} size={22} /></span>
      <div>
        <div className="font-semibold">Ainda não há visitas neste período</div>
        <p className="text-dim m-0 mt-0.5 text-[13px]">Os números aparecem aqui assim que alguém abrir uma página. As suas próprias visitas, logado, não contam.</p>
      </div>
    </div>
  );
}

function Delta({ value, vs }: { value: number | null; vs: string }) {
  if (value === null) {return <span className="text-faint text-xs" title="Sem dados no período anterior para comparar">sem comparação</span>;}
  const tone = value > 0 ? "text-emerald-400 bg-emerald-400/10" : value < 0 ? "text-red-400 bg-red-400/10" : "text-dim bg-line";
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${tone}`} title={`${value > 0 ? "+" : ""}${value}% ${vs}`}>
      {value > 0 ? "▲" : value < 0 ? "▼" : "●"} {Math.abs(value)}%
    </span>
  );
}

function Kpi({ icon, name, value, test, hint, delta, vs, small }: { icon: string; name: string; value: string; test: string; hint: string; delta?: number | null; vs?: string; small?: boolean }) {
  return (
    <li className={`${card} flex flex-col gap-3 ${small ? "p-4" : "p-5"}`}>
      <div className="flex items-center gap-2.5">
        <span className="bg-cta/15 text-signal-soft flex size-8 flex-none items-center justify-center rounded-lg"><PathIcon d={icon} size={17} strokeWidth={1.9} /></span>
        <span className="text-soft min-w-0 flex-1 text-[13px] font-semibold">{name}</span>
      </div>
      <div className="flex items-baseline gap-3">
        <b className={`font-display leading-none font-extrabold tabular-nums ${small ? "text-[26px]" : "text-[34px]"}`} data-testid={`total-${test}`}>{value}</b>
        {delta !== undefined && vs ? <Delta value={delta} vs={vs} /> : null}
      </div>
      <p className="text-dim m-0 text-xs leading-relaxed">{hint}</p>
    </li>
  );
}

/** Views per day as bars (the full bar) with the visitors inside it; a few day marks and a scale to read them by. */
function Series({ series }: { series: Data["series"] }) {
  const peak = Math.max(0, ...series.map((d) => d.views));
  const max = Math.max(1, peak);
  const dm = (day: string) => day.split("-").reverse().slice(0, 2).join("/");
  const marks = [0, Math.floor((series.length - 1) / 2), series.length - 1];
  return (
    <div className={`${card} p-5`}>
      <div className="text-dim mb-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
        <span className="flex items-center gap-1.5"><i className="bg-cta/35 inline-block size-2.5 rounded-sm" />Visualizações</span>
        <span className="flex items-center gap-1.5"><i className="bg-cta inline-block size-2.5 rounded-sm" />Visitantes</span>
        <span className="ml-auto">Pico: {nf.format(peak)} por dia</span>
      </div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
          {[0, 1, 2].map((i) => <span key={i} className="border-line-2 w-full border-t border-dashed" />)}
        </div>
        <div className="relative flex h-40 items-end gap-[3px]" data-testid="series">
          {series.map((d) => (
            <div
              key={d.day}
              className="group flex h-full min-w-0 flex-1 items-end"
              title={`${dm(d.day)}: ${d.views} ${d.views === 1 ? "visualização" : "visualizações"} · ${d.visitors} ${d.visitors === 1 ? "visitante" : "visitantes"}`}
            >
              {d.views ? (
                <div className="bg-cta/35 group-hover:bg-cta/55 relative flex w-full items-end rounded-t-sm" style={{ height: `${Math.max(5, (d.views / max) * 100)}%` }}>
                  <div className="bg-cta w-full rounded-t-sm" style={{ height: `${Math.max(12, (d.visitors / d.views) * 100)}%` }} />
                </div>
              ) : <div className="bg-line-2 h-px w-full" />}
            </div>
          ))}
        </div>
      </div>
      <div className="text-faint mt-2 flex justify-between text-[11px] tabular-nums" aria-hidden="true">
        {marks.map((i) => <span key={i}>{dm(series[i]!.day)}</span>)}
      </div>
      <ul className="sr-only">
        {series.map((d) => <li key={d.day}>{d.day}: {d.views} visualizações</li>)}
      </ul>
    </div>
  );
}

type Link_ = { to: "/posts/$slug" | "/projetos/$slug"; params: { slug: string } };

const lcpTone = (ms: number | null) => (ms === null ? "text-dim" : ms <= 2500 ? "text-emerald-400" : ms <= 4000 ? "text-amber-400" : "text-red-400");

function Table({ title, rows, name, href, reading, lcp, note }: { title: string; rows: Array<Stats>; name: (target: string) => string; href?: (target: string) => Link_; reading?: boolean; lcp?: boolean; note: string }) {
  const th = "px-2 py-2 text-right text-[11px] font-semibold tracking-[0.04em] uppercase";
  return (
    <section aria-label={title} className={`${card} overflow-hidden`}>
      <div className="flex items-baseline gap-2 px-5 pt-4 pb-1">
        <h3 className="m-0 text-[15px] font-semibold">{title}</h3>
        <span className="text-faint text-xs">{rows.length} {rows.length === 1 ? "item" : "itens"}</span>
      </div>
      <p className="text-dim m-0 px-5 pb-3 text-xs leading-relaxed">{note}</p>
      {rows.length === 0 ? <p className="text-dim m-0 px-5 pb-5 text-[13px]">Nada visto neste período.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]" data-testid={`table-${title.toLowerCase()}`}>
            <thead>
              <tr className="text-faint border-line border-y bg-white/[0.02]">
                <th className="px-5 py-2 text-left text-[11px] font-semibold tracking-[0.04em] uppercase">Nome</th>
                <th className={th} title="Vezes que foi aberto">Views</th>
                <th className={th} title="Pessoas diferentes por dia">Visitantes</th>
                <th className={th} title="Tempo médio com a página à vista">Tempo</th>
                {reading ? <th className={th} title="Visitas que chegaram a 75% da página">Leram até o fim</th> : null}
                {lcp ? <th className={th} title="Tempo até o maior elemento aparecer">Carregou em</th> : null}
                <th className={`${th} pr-5`} title="Cliques em links para fora do site">Saídas</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const link = href?.(row.target);
                return (
                  <tr key={row.target} className="border-line hover:[@media(hover:hover)]:bg-row-hover border-t">
                    <td className="max-w-[280px] truncate px-5 py-3 font-semibold" title={name(row.target)}>
                      {link ? <Link to={link.to} params={link.params} search={{}} className="hover:underline">{name(row.target)}</Link> : name(row.target)}
                    </td>
                    <td className="px-2 text-right tabular-nums">{nf.format(row.views)}</td>
                    <td className="px-2 text-right tabular-nums">{nf.format(row.visitors)}</td>
                    <td className="px-2 text-right tabular-nums">{duration(row.avgSeconds)}</td>
                    {reading ? (
                      <td className="px-2 text-right tabular-nums">
                        <span className="inline-flex items-center justify-end gap-2">
                          <span className="bg-line-2 hidden h-1.5 w-12 overflow-hidden rounded-full sm:block"><span className="bg-cta block h-full rounded-full" style={{ width: `${Math.round(row.readRate * 100)}%` }} /></span>
                          {percent(row.readRate)}
                        </span>
                      </td>
                    ) : null}
                    {lcp ? <td className={`px-2 text-right font-semibold tabular-nums ${lcpTone(row.lcp)}`}>{seconds1(row.lcp)}</td> : null}
                    <td className="px-2 pr-5 text-right tabular-nums">{nf.format(row.clicks)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Ranking({ title, hint, rows, empty }: { title: string; hint: string; rows: Array<{ name: string; count: number }>; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section aria-label={title} className={`${card} flex flex-col p-5`}>
      <h3 className="m-0 text-[15px] font-semibold">{title}</h3>
      <p className="text-dim m-0 mt-1 mb-4 text-xs leading-relaxed">{hint}</p>
      {rows.length === 0 ? <p className="text-faint m-0 mt-auto text-[13px]">{empty}</p> : (
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {rows.map((row, i) => (
            <li key={row.name} className="flex flex-col gap-1.5 text-[13px]">
              <span className="flex items-baseline gap-2">
                <span className="text-faint w-4 flex-none text-[11px] tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate" title={row.name}>{row.name}</span>
                <b className="tabular-nums">{nf.format(row.count)}</b>
              </span>
              <span className="bg-line-2 ml-6 h-1 rounded-full"><span className="bg-cta block h-full rounded-full" style={{ width: `${(row.count / max) * 100}%` }} /></span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const TERMS: Array<[string, string]> = [
  ["Visualização", "Uma página aberta. Se a mesma pessoa abre três páginas, são três visualizações."],
  ["Visitante", "Uma pessoa (na verdade, um aparelho) em um dia. Voltando no dia seguinte, conta como outro visitante: o site não segue ninguém."],
  ["Sessão", "Uma visita inteira. Termina quando a pessoa fica 30 minutos parada ou o dia vira."],
  ["Leram até o fim", "Visitas que rolaram a página até 75% dela. Páginas curtas demais para rolar contam como zero."],
  ["Saíram na 1ª página", "Sessões com uma única página aberta. Não é ruim por si só: num post, quem leu e foi embora conta aqui."],
  ["Carregou em", "Tempo até aparecer o maior elemento da tela (LCP). Bom: até 2,5 s. Atenção: até 4 s. Lento: acima disso."],
  ["Conversão", "Algo que importa para você: uma mensagem enviada pelo contato ou um arquivo baixado."],
  ["O que não entra", "As suas visitas logado, a tela de entrada, as páginas de design e endereços que não existem."],
];

function Glossary() {
  return (
    <section aria-label="Como ler os números" className={`${card} p-6`}>
      <h2 className="font-display m-0 text-lg font-extrabold">Como ler os números</h2>
      <p className="text-dim m-0 mt-0.5 mb-5 text-[13px]">Sem cookies e sem guardar endereços: os dados ficam no seu banco e somem depois de 400 dias.</p>
      <dl className="m-0 grid gap-x-8 gap-y-4 md:grid-cols-2">
        {TERMS.map(([term, text]) => (
          <div key={term}>
            <dt className="text-[13px] font-semibold">{term}</dt>
            <dd className="text-dim m-0 mt-0.5 text-xs leading-relaxed">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
