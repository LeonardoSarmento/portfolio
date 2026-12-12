import { useState } from "react";
import type { ReactNode } from "react";

import { BotAvatar } from "@/components/ui/bot-avatar";
import { LeavePrompt, ListSkeleton, NoResultsState, NotFoundState, SendErrorBanner, EmptyListState, btnGhost, btnPrimary } from "@/components/ui/states";
import { MenuButton } from "@/components/layout/mobile-nav";

// The specification boards of the design (15 states, 17 avatar, 18 motion, 19 worst case), as pages
// of the app under /design: the same pieces the real screens use, shown together.

const tag = "text-faint text-[11px] tracking-[0.06em] uppercase";
const mono = "font-mono text-xs";
const Page = ({ children }: { children: ReactNode }) => (
  <div className="font-ui h-full overflow-y-auto px-5 py-9 text-sm md:px-10">
    <div className="mb-4 md:hidden"><MenuButton /></div>
    {children}
  </div>
);
const Intro = ({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) => (
  <header className="mb-6">
    <div className={`${tag} mb-1.5`}>{kicker}</div>
    <h1 className="font-display m-0 mb-2 text-[30px] leading-tight font-extrabold tracking-tight text-balance">{title}</h1>
    <p className="text-dim m-0 max-w-[78ch] leading-relaxed">{children}</p>
  </header>
);
const Segmented = ({ options, value, onChange, width, label }: { options: Array<[string, string]>; value: string; onChange: (v: string) => void; width: number; label: string }) => (
  <div role="group" aria-label={label} className="bg-field-2 border-line-2 relative flex flex-none rounded-[9px] border p-0.5">
    <span aria-hidden="true" data-pill className="bg-line absolute top-0.5 left-0.5 h-[26px] rounded-[7px] transition-transform duration-200 ease-[cubic-bezier(0.77,0,0.175,1)]" style={{ width, transform: `translateX(${options.findIndex(([v]) => v === value) * width}px)` }} />
    {options.map(([v, text]) => (
      <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`relative h-[26px] rounded-[7px] text-xs ${value === v ? "text-foreground" : "text-dim"}`} style={{ width }}>{text}</button>
    ))}
  </div>
);

/* ------------------------------------------------------------------ 15 · states */
const Card = ({ title, pill, children }: { title: ReactNode; pill: string; children: ReactNode }) => (
  <section aria-label={typeof title === "string" ? title : pill} className="border-line flex min-w-0 flex-col overflow-hidden rounded-[14px] border bg-[#111111]">
    <div className="border-b-[#222] text-dim flex items-center gap-2 border-b bg-[#0e0e0e] px-4 py-2.5 text-xs">
      <b className="text-foreground font-semibold">{title}</b>
      <span className="border-line-2 text-dim rounded-full border px-2 text-[11px] leading-[18px]">{pill}</span>
    </div>
    {children}
  </section>
);

export function StatesPage() {
  return (
    <Page>
      <Intro kicker="ESPECIFICAÇÃO · estados" title="Vazio, carregando, sem resultados, erro, aviso ao sair e 404">
        Cada tela desenha estes seis estados, com o avatar no estado certo. As mesmas peças aparecem nas telas reais.
      </Intro>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Lista vazia" pill="Posts"><EmptyListState label="[label]" onClear={<span className={btnGhost}>Limpar filtro</span>} /></Card>
        <Card title="Carregando" pill="Posts"><ListSkeleton /></Card>
        <Card title="Sem resultados" pill="Busca global">
          <div className="border-b border-b-[#222] flex items-center gap-2.5 px-[18px] py-4"><span className="text-signal-soft">⌕</span><span className="font-display text-base font-bold">kubernetes</span></div>
          <NoResultsState term="kubernetes" suggestions={["stack", "tanstack", "notas"].map((s) => <span key={s} className="border-line-2 text-soft rounded-full border px-2.5 py-0.5 text-xs">{s}</span>)} action={<span className={btnGhost}>Sugerir este tema ao autor</span>} />
        </Card>
        <Card title="Erro de envio" pill="Contato">
          <div className="p-[18px]">
            <SendErrorBanner />
            <div className="border-line text-dim border-b py-2 text-[13px]">Assunto · <span className="text-foreground">Sobre uma vaga</span></div>
            <div className="text-soft py-2.5 pb-[18px] text-[13px] leading-relaxed">Oi Leonardo, vi seu projeto e gostaria de…</div>
            <div className="flex gap-2.5"><span className={btnPrimary}>Tentar de novo</span><span className={btnGhost}>Copiar e-mail</span></div>
          </div>
        </Card>
        <Card title="Sair com alterações" pill="Editor · só autor">
          <div className="flex flex-1 items-center justify-center px-6 py-[34px]"><LeavePrompt discard={<span className={`${btnGhost} h-[34px]`}>Descartar</span>} save={<span className={`${btnPrimary} h-[34px]`}>Salvar e sair</span>} /></div>
        </Card>
        <Card title="E-mail não encontrado" pill="Leitura · 404"><NotFoundState title="Este e-mail foi arquivado ou não existe" /></Card>
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ 17 · avatar */
const BOT_STATES = [
  { name: "idle", title: "Em espera", desc: "Calmo: respira, balança e pisca. Um bot happy pula.", where: "Identidade na sidebar, no cabeçalho dos posts e na assinatura (calm). Sobre (completo)." },
  { name: "thinking", title: "Pensando", desc: "O corpo dá lugar a três pontos que pulam em sequência.", where: "Carregando a lista, buscando na busca global." },
  { name: "working", title: "Trabalhando", desc: "Curvado sobre o trabalho, balanço rápido, olhos inquietos. De tempos em tempos uma fita varre o corpo.", where: "Salvando rascunho, publicando, enviando mensagem de contato." },
  { name: "waiting", title: "Aguardando", desc: "Encosta de lado, olhos em fenda, suspira de vez em quando.", where: "Lista vazia, busca sem resultados, aviso ao sair do editor." },
  { name: "blocked", title: "Bloqueado", desc: "O corpo dá lugar a um ponto de exclamação que pula e treme.", where: "Erro de envio, 404, sem permissão para ver o editor." },
  { name: "done", title: "Concluído", desc: "Comemora dentro de uma gaiola de fitas e depois descansa.", where: "Mensagem enviada, post publicado." },
] as const;

export function BotStatesPage() {
  const [mood, setMood] = useState<"neutral" | "happy">("neutral");
  return (
    <Page>
      <div className="mb-6 flex flex-wrap items-end gap-6">
        <Intro kicker="COMPONENTE · open-bot-avatar (MIT)" title="Avatar do bot: seis estados, um humor">
          Uma silhueta e dois olhos, sem boca. A expressão vem dos olhos (<b className="text-foreground font-semibold">mood</b>) e do movimento de cada <b className="text-foreground font-semibold">state</b>. Aqui o pacote real desenha cada estado.
        </Intro>
        <Segmented label="Humor" options={[["neutral", "neutral"], ["happy", "happy"]]} value={mood} onChange={(v) => setMood(v as "neutral" | "happy")} width={84} />
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {BOT_STATES.map((c) => (
          <section key={c.name} aria-label={c.name} className="border-line flex min-w-0 flex-col gap-3.5 rounded-2xl border bg-[#111111] p-5">
            <div className="flex items-center gap-5">
              <div className="flex size-28 flex-none items-center justify-center rounded-[14px] border border-[#1f1f1f] bg-[#0d0d0d]"><BotAvatar size={88} state={c.name} mood={mood} /></div>
              <div className="min-w-0"><div className="text-signal-soft mb-1 font-mono text-sm">{c.name}</div><div className="leading-tight font-semibold">{c.title}</div></div>
            </div>
            <p className="text-dim m-0 text-[13px] leading-relaxed">{c.desc}</p>
            <div className="border-t border-t-[#222] pt-3"><div className={`${tag} mb-1.5`}>Onde aparece</div><div className="text-body-text text-[13px] leading-relaxed">{c.where}</div></div>
          </section>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[5fr_7fr]">
        <section aria-label="Tamanhos" className="border-line flex flex-col gap-3.5 rounded-2xl border bg-[#111111] p-5">
          <div className={tag}>Tamanhos · idle calm → completo</div>
          <div className="flex items-end gap-6">
            {[[18, "salvo"], [34, "sidebar"], [48, "autor"], [112, "Sobre"]].map(([size, where]) => (
              <div key={where} className="text-center"><BotAvatar size={size as number} mood={mood} still={(size as number) < 112} /><div className="text-faint mt-1.5 text-[11px]">{size} · {where}</div></div>
            ))}
          </div>
          <p className="text-dim m-0 text-[12.5px] leading-relaxed">Em telas densas o idle só pisca (primeira vez após 2,5 s, depois a cada 6 s). Respirar e balançar ficam para as telas raras, como Sobre e os estados. Com movimento reduzido, nada se move.</p>
        </section>
        <section aria-label="No app" className="border-line flex flex-col gap-3.5 rounded-2xl border bg-[#111111] p-5">
          <div className={tag}>No app · apps/web</div>
          <pre className="m-0 font-mono text-[12.5px] leading-[1.7] break-words whitespace-pre-wrap text-soft">{`import { getExample } from "open-bot-avatar";
import { mountAvatar } from "open-bot-avatar/dom";

const avatar = mountAvatar(el, {
  definition: getExample("chat")!,
  color: "#4ade80",
  state: "idle",
  mood: "happy",
  followPointer: false,   // decorativo: sem rastrear o mouse
  reducedMotion: "system",
});

avatar.update({ state: "working" });  // salvando
avatar.update({ state: "done" });     // publicado
avatar.destroy();`}</pre>
          <p className="text-dim m-0 text-[12.5px] leading-relaxed">O elemento precisa de tamanho explícito e proporção quadrada. O avatar é um <code className="font-mono">role="img"</code> com nome; ao lado de texto que já diz o mesmo (nome do autor), fica decorativo (<code className="font-mono">label: ""</code>).</p>
        </section>
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ 18 · motion */
const RULES: Array<[string, "no" | "yes" | "part", string, string, string, string]> = [
  ["Sidebar: recolher (B)", "no", "Não", "Troca instantânea. Largura nunca anima; rótulos somem e voltam sem transição.", "0", "—"],
  ["Busca global (Ctrl K)", "no", "Não", "Abre por teclado, 100+ vezes por dia. Só o material translúcido (blur 3 px).", "0", "—"],
  ["Atalhos (?), J, K, Esc, N", "no", "Não", "Ação de teclado: nada anima. A seleção troca de linha na hora.", "0", "—"],
  ["Hover em linhas e links", "part", "Só cor", "background-color e color, sem escala. Só com (hover: hover) e (pointer: fine).", "120–150 ms", "ease"],
  ["Botões e links-botão", "yes", "Sim", "scale(.97) no :active. Propriedades listadas, nunca “all”.", "160 ms", "ease-out"],
  ["Tooltip (sidebar recolhida)", "yes", "Sim", "opacity + scale(.97) saindo do ícone; atraso de 300 ms antes do primeiro.", "125 ms", "ease-out"],
  ["Popover e menu", "yes", "Sim", "opacity + scale(.95), origem no gatilho. Itens do menu não escalonam.", "200 ms (sai 140)", "ease-out"],
  ["Composer (Contato)", "yes", "Sim", "opacity + translateY(8px) + scale(.97), origem no canto inferior direito.", "200 ms", "ease-out"],
  ["Sheet lateral e gaveta", "yes", "Sim", "translateX(±100%). Fundo escurece em opacity, 260 ms. Clicar no fundo fecha.", "380–420 ms (sai na hora)", ".32,.72,0,1"],
  ["Bottom sheet (mobile)", "yes", "Sim", "translateY(100%). Durante o arrasto não há transição: acompanha o dedo 1:1.", "460 ms", ".32,.72,0,1"],
  ["Controles segmentados", "yes", "Sim", "O indicador desliza com translateX; o texto não troca de cor em fade.", "200–220 ms", "ease-in-out"],
  ["Skeleton", "part", "Pulso", "Só opacidade, e só em carregamentos acima de 300 ms. Sem shimmer. Mesmo tamanho do conteúdo final.", "1,6 s", "ease-in-out"],
  ["Sobre (1ª visita)", "yes", "Sim", "Uma entrada por contêiner: opacity + translateY(8px), atrasos 0, 50, 90 e 120 ms.", "300 ms", "ease-out"],
  ["Movimento reduzido", "part", "Reduz", "Troca movimento por fade de opacidade; sem escala no :active; sheets viram fade; avatar fica parado.", "200 ms", "ease-out"],
];
const tone = { no: "text-[#fca5a5]", yes: "text-signal-soft", part: "text-[#fcd34d]" } as const;

export function MotionPage() {
  const [pop, setPop] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState(false);
  const demo = "border-line flex min-h-[210px] min-w-0 flex-col gap-3 rounded-[14px] border bg-[#111111] p-4";
  const btn = "border-line-3 text-foreground h-9 rounded-lg border bg-transparent px-3.5 text-[13px] active:scale-[0.97] [transition:transform_160ms_cubic-bezier(0.23,1,0.32,1)]";
  return (
    <Page>
      <Intro kicker="ESPECIFICAÇÃO · movimento e toque" title="O que anima, o que não anima e por quê">
        Regra de ouro: tudo que é acionado por teclado ou usado dezenas de vezes por dia não anima. Só <span className={mono}>transform</span> e <span className={mono}>opacity</span> se movem. Nada nasce de <span className={mono}>scale(0)</span>, nada usa <span className={mono}>ease-in</span>, e a saída é mais rápida que a entrada.
      </Intro>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <section className={demo}>
          <div className={tag}>Botão · pressionar</div>
          <p className="text-dim m-0 text-[12.5px] leading-normal">scale(.97) no :active, 160 ms ease-out. Responde ao pressionar, não ao soltar.</p>
          <div className="flex flex-1 items-center justify-center"><button type="button" className={`${btn} bg-cta h-[42px] px-[22px] font-semibold text-white`}>Segure para ver</button></div>
        </section>
        <section className={demo}>
          <div className={tag}>Popover · origem no gatilho</div>
          <p className="text-dim m-0 text-[12.5px] leading-normal">opacity + scale(.95) saindo do botão. 200 ms entra, 140 ms sai.</p>
          <div className="relative flex-1">
            <button type="button" className={btn} aria-expanded={pop} onClick={() => setPop((v) => !v)}>Menu</button>
            <div role="menu" aria-hidden={!pop} className="border-line-3 bg-card absolute top-11 left-0 w-40 origin-top-left rounded-[10px] border p-1.5 text-[13px]" style={{ opacity: pop ? 1 : 0, transform: pop ? "scale(1)" : "scale(.95)", pointerEvents: pop ? "auto" : "none", transition: `opacity ${pop ? 200 : 140}ms cubic-bezier(.23,1,.32,1), transform ${pop ? 200 : 140}ms cubic-bezier(.23,1,.32,1)` }}>
              <div className="rounded-[7px] px-2.5 py-2">Copiar link</div><div className="rounded-[7px] px-2.5 py-2">Arquivar</div><div className="rounded-[7px] px-2.5 py-2 text-[#fca5a5]">Excluir</div>
            </div>
          </div>
        </section>
        <section className={demo}>
          <div className={tag}>Sheet · curva de gaveta</div>
          <p className="text-dim m-0 text-[12.5px] leading-normal">translateY(100%), cubic-bezier(.32,.72,0,1). Entra em 460 ms, sai em 280 ms.</p>
          <div className="border-line relative min-h-24 flex-1 overflow-hidden rounded-[10px] border bg-[#0d0d0d]">
            <button type="button" className={`${btn} absolute top-2.5 left-2.5 h-[30px] text-xs`} onClick={() => setSheet((v) => !v)}>Abrir sheet</button>
            <div aria-hidden="true" onClick={() => setSheet(false)} className="absolute inset-0 bg-black/55" style={{ opacity: sheet ? 1 : 0, pointerEvents: sheet ? "auto" : "none", transition: "opacity 260ms ease-out" }} />
            <div role="dialog" aria-label="Exemplo de sheet" className="border-t-line-2 bg-field-2 absolute right-0 bottom-0 left-0 rounded-t-[14px] border-t pb-4" style={{ transform: sheet ? "translateY(0)" : "translateY(100%)", transition: `transform ${sheet ? 460 : 280}ms cubic-bezier(.32,.72,0,1)` }}>
              <div className="bg-line-3 mx-auto my-2 h-1 w-8 rounded-sm" /><div className="px-3.5 text-[12.5px] text-soft">Toque fora para fechar</div>
            </div>
          </div>
        </section>
        <section className={demo}>
          <div className={tag}>Toast · 400 ms</div>
          <p className="text-dim m-0 text-[12.5px] leading-normal">Entra e sai pela mesma borda, com transição (não keyframe), para poder ser interrompido.</p>
          <div className="border-line relative min-h-24 flex-1 overflow-hidden rounded-[10px] border bg-[#0d0d0d]">
            <button type="button" className={`${btn} absolute top-2.5 left-2.5 h-[30px] text-xs`} onClick={() => setToast((v) => !v)}>Mostrar toast</button>
            <div role="status" className="border-line-2 bg-card absolute right-2.5 bottom-2.5 flex items-center gap-2 rounded-[10px] border px-3 py-2 text-xs" style={{ opacity: toast ? 1 : 0, transform: toast ? "translateX(0)" : "translateX(24px)", transition: "opacity 400ms cubic-bezier(.23,1,.32,1), transform 400ms cubic-bezier(.23,1,.32,1)" }}>
              <span className="bg-signal size-2 flex-none rounded-full" />Mensagem enviada
            </div>
          </div>
        </section>
      </div>

      <section aria-label="Regras de movimento" className="border-line overflow-x-auto rounded-[14px] border bg-[#111111]">
        <div className="min-w-[900px]">
          <div className="text-faint grid grid-cols-[200px_92px_minmax(0,1fr)_150px_190px] gap-3 bg-[#0e0e0e] px-4 py-2.5 text-[11px] tracking-[0.06em] uppercase"><div>Elemento</div><div>Anima?</div><div>Como</div><div>Duração</div><div>Curva</div></div>
          {RULES.map(([name, kind, label, how, duration, curve]) => (
            <div key={name} className="grid grid-cols-[200px_92px_minmax(0,1fr)_150px_190px] items-start gap-3 border-t border-t-[#1f1f1f] px-4 py-[9px] text-[13px] leading-normal">
              <div>{name}</div><div className={tone[kind]}>{label}</div><div className="text-soft">{how}</div><div className={mono}>{duration}</div><div className={mono}>{curve}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-4 grid gap-4 md:grid-cols-3">
        {[["Toque · mobile", "Alvos de 44 px. Campos de 16 px (sem zoom no iOS). touch-action: manipulation, tap highlight desligado, 100svh no shell, env(safe-area-inset-bottom) em barras e sheets, hover só com ponteiro fino."], ["Sem saltos de layout", "Capa e imagens com aspect-ratio. Skeleton com a forma das linhas reais. Números com tabular-nums. Botões não mudam de largura ao trocar o rótulo."], ["Texto e material", "Títulos com text-wrap: balance e tracking de −0,02 em. Barra do editor translúcida (blur 14 px, saturate 160%). Foco visível em verde, 2 px."]].map(([title, text]) => (
          <div key={title} className="border-line rounded-[14px] border bg-[#111111] p-4"><div className={`${tag} mb-2`}>{title}</div><div className="text-soft text-[13px] leading-[1.7]">{text}</div></div>
        ))}
      </section>
    </Page>
  );
}

/* ------------------------------------------------------------------ 19 · worst case */
const NORMAL = [
  { from: "Leonardo Sarmento", date: "5 dez", subject: "Por que escolhi TanStack para o novo portfólio", preview: "Router, Query e Table cobrem rotas, dados e listas com tipagem de ponta a ponta.", labels: ["stack", "notas"], att: 0, unread: true },
  { from: "Leonardo Sarmento", date: "1 dez", subject: "Olá, mundo — bem-vindo ao meu portfólio", preview: "Oi! Este portfólio funciona como uma caixa de entrada: cada post é um e-mail.", labels: ["novidades"], att: 2, unread: false },
  { from: "Leonardo Sarmento", date: "28 nov", subject: "Notas sobre o novo editor", preview: "O editor agora aceita texto rico, mas guarda tudo em Markdown por baixo.", labels: ["notas"], att: 0, unread: false },
];
const WORST = [
  { from: "Maria Fernanda de Albuquerque Montenegro-Vasconcelos Sobrinho", date: "12 dez 2026", subject: "Re: Re: Re: Fwd: Uma pergunta extremamente longa sobre arquitetura de aplicações com TanStack Start, Hono, tRPC e Cloudflare Workers em produção", preview: "Olá Leonardo, escrevo para perguntar como você lidou com migrações de banco em D1 quando a aplicação já está no ar, com várias versões do worker convivendo ao mesmo tempo, e se vale a pena separar os bindings por ambiente ou manter tudo num único projeto grande.", labels: ["arquitetura-de-software-distribuída", "cloudflare", "d1", "drizzle"], att: 1243, unread: true },
  { from: "李小龍 / 山田太郎 🚀🔥", date: "", subject: "日本語のとても長いタイトルのメールとスペースなしの文字列ですがちゃんと切れますか", preview: "", labels: [], att: 0, unread: false },
  { from: "a", date: "1 dez", subject: "", preview: "averyveryveryverylongunbrokenstringwithoutanyspacesorbreakpoints_averyveryveryveryveryverylong@example-domain-name-that-never-ends.com", labels: ["x"], att: 7, unread: false },
];

export function WorstCasePage() {
  const [worst, setWorst] = useState(true);
  const rows = worst ? WORST : NORMAL;
  const cap = (n: number) => (n > 99 ? "99+" : String(n));
  const one = "min-w-0 truncate";
  const chip = "border-line-3 text-soft flex-none rounded-full border px-2 text-[11px] leading-[18px] whitespace-nowrap";
  return (
    <div className="font-ui flex h-full min-h-0 text-sm">
      <section aria-label="Lista" className="border-line flex w-full min-w-0 flex-none flex-col overflow-y-auto border-r md:w-[400px]">
        <header className="border-line flex items-center gap-2.5 border-b px-4 py-3.5">
          <span className="md:hidden"><MenuButton /></span>
          <h2 className={`font-display m-0 flex-1 text-lg font-extrabold ${one}`}>Caixa de entrada</h2>
          <Segmented label="Dados" options={[["normal", "Normal"], ["worst", "Pior caso"]]} value={worst ? "worst" : "normal"} onChange={(v) => setWorst(v === "worst")} width={78} />
        </header>
        {rows.map((r, i) => (
          <div key={i} className="border-line flex min-w-0 flex-col gap-[5px] border-b px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className={`size-2 flex-none rounded-full ${r.unread ? "bg-signal" : "bg-transparent"}`} />
              <b className={`flex-1 font-semibold ${one}`}>{r.from}</b>
              <span className="text-dim flex-none text-xs whitespace-nowrap">{r.date}</span>
            </div>
            <div className={`${one} ${r.subject ? "font-semibold" : "font-normal text-faint italic"}`}>{r.subject || "(sem assunto)"}</div>
            <div className={`line-clamp-2 min-w-0 text-xs leading-normal [overflow-wrap:anywhere] ${r.preview ? "text-dim" : "text-faint italic"}`}>{r.preview || "(sem prévia)"}</div>
            <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
              {r.labels.slice(0, 2).map((l) => <span key={l} className={`${chip} max-w-[10rem] truncate`}>{l}</span>)}
              {r.labels.length > 2 ? <span className="text-dim flex-none text-[11px]">+{r.labels.length - 2}</span> : null}
              <span className="flex-1" />
              {r.att ? <span className="text-dim flex-none text-xs whitespace-nowrap">📎 {cap(r.att)}</span> : null}
            </div>
          </div>
        ))}
      </section>
      <main className="hidden min-w-0 flex-1 flex-col gap-5 overflow-y-auto px-10 py-7 md:flex">
        <article className="max-w-[720px] min-w-0">
          <h1 className="font-display m-0 mb-3.5 text-[28px] leading-tight font-extrabold [overflow-wrap:anywhere]">{worst ? "Re: Re: Re: Fwd: Uma pergunta extremamente longa sobre arquitetura de aplicações com TanStack Start, Hono, tRPC e Cloudflare Workers em produção" : "Por que escolhi TanStack para o novo portfólio"}</h1>
          <div className="mb-[18px] flex min-w-0 items-center gap-3">
            <BotAvatar size={40} still />
            <div className="min-w-0 flex-1">
              <div className={`${one} font-semibold`}>{worst ? "Maria Fernanda de Albuquerque Montenegro-Vasconcelos Sobrinho" : "Leonardo Sarmento"}</div>
              <div className="text-dim truncate text-xs [overflow-wrap:anywhere]">{worst ? "maria.fernanda.albuquerque.montenegro.vasconcelos.sobrinho@departamento-de-engenharia-de-software.exemplo-de-dominio-muito-longo.com.br" : "leonardo@exemplo.com"}</div>
            </div>
          </div>
          <div className={`${tag} mb-2`}>Anexos · {worst ? "1.243" : "2"}</div>
          <div className="flex flex-col gap-1.5">
            {(worst ? [["relatório-final-v3-(revisado-por-todos-os-times)-2026-12-06-versão-definitiva-agora-vai", ".pdf", "48,2 MB"], ["a", ".png", "1 KB"]] : [["greeting", ".ts", "2 KB"], ["diagrama", ".png", "84 KB"]]).map(([base, ext, size]) => (
              <div key={base} className="border-line flex min-w-0 items-center gap-2.5 rounded-[10px] border px-2.5 py-2">
                <span className="h-[26px] w-9 flex-none rounded-md bg-[#1f1f1f]" />
                <span className={`${one} flex-[1_1_auto] text-[13px]`}>{base}</span><span className="flex-none text-[13px]">{ext}</span>
                <span className="text-dim flex-none text-xs whitespace-nowrap">{size}</span>
              </div>
            ))}
          </div>
        </article>
        <section className="border-line max-w-[720px] rounded-[14px] border bg-[#111111] px-5 py-[18px]">
          <div className={`${tag} mb-2.5`}>O que cada regra evita</div>
          <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-x-3.5 gap-y-2 text-[13px] leading-normal">
            {[["min-width: 0", "Coluna de texto que empurra a data e os chips para fora do cartão."], ["ellipsis (1 linha)", "Remetente e assunto longos. Nome completo continua acessível ao abrir."], ["line-clamp 2", "Prévia sem limite que deixa uma linha da lista maior que as outras."], ["overflow-wrap: anywhere", "E-mails e URLs sem espaço que estouram a largura."], ["nome do arquivo", "Corta o meio, não a extensão: a extensão fica sempre visível."], ["contagem 99+", "Números que não cabem no selo: acima de 99 vira “99+”."]].map(([k, v]) => (
              <div key={k} className="contents"><span className="text-signal-soft font-mono text-xs">{k}</span><span className="text-soft">{v}</span></div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
