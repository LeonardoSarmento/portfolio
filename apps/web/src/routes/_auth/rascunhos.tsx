import { Link, createFileRoute } from "@tanstack/react-router";
import type { KeyboardEvent as ReactKeyEvent, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { BotAvatar } from "@/components/ui/bot-avatar";
import { MenuButton } from "@/components/layout/mobile-nav";
import { PathIcon } from "@/components/ui/path-icon";
import { ListSkeleton } from "@/components/ui/states";
import { dayOf } from "@/lib/posts";
import { ADMIN_LIST_LIMIT, usePostMutations, useAdminPosts } from "@/lib/posts-admin";

export const Route = createFileRoute("/_auth/rascunhos")({
  head: () => ({ meta: [{ title: "Rascunhos" }] }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(
      context.trpc.post.adminList.queryOptions({ limit: ADMIN_LIST_LIMIT }),
    ),
  pendingComponent: () => (
    <div className="font-ui text-sm" aria-label="Carregando os rascunhos">
      <header className="border-line border-b px-5 py-3.5"><h1 className="font-display m-0 text-[22px] font-extrabold">Rascunhos</h1></header>
      <ListSkeleton />
    </div>
  ),
  component: Drafts,
});

/** "agora", "há 2 min", "há 3 h", "ontem", "há 5 dias", then the date. */
function savedAgo(updatedAt: unknown) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(updatedAt as string).getTime()) / 60_000));
  if (minutes < 1) {return "agora";}
  if (minutes < 60) {return `há ${minutes} min`;}
  const hours = Math.round(minutes / 60);
  if (hours < 24) {return `há ${hours} h`;}
  const days = Math.round(hours / 24);
  if (days === 1) {return "ontem";}
  return days < 30 ? `há ${days} dias` : `em ${dayOf(updatedAt as string)}`;
}

type Tab = "todos" | "rascunhos" | "publicados";
type Order = "recentes" | "antigos" | "titulo";
const ORDERS: Record<Order, string> = { recentes: "Mais recentes", antigos: "Mais antigos", titulo: "Título (A–Z)" };

// The author's workshop on one screen: a filterable list on the left (tabs, search, order) and the post
// under the pointer or the keyboard focus on the right, with its excerpt, labels and what can be done.
// Below xl there is no room for the second column: the list takes the width and the "⋯" menu has the actions.
function Drafts() {
  const { data } = useAdminPosts();
  const { remove } = usePostMutations();
  type Post = (typeof data.items)[number];
  const [menu, setMenu] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("rascunhos");
  const [order, setOrder] = useState<Order>("recentes");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const drafts = data.items.filter((post) => post.status !== "published");
  const publishedCount = data.items.length - drafts.length;
  const time = (post: Post) => new Date(post.updatedAt as string).getTime();
  const needle = query.trim().toLowerCase();
  const rows = data.items
    .filter((post) => (tab === "todos" ? true : tab === "publicados" ? post.status === "published" : post.status !== "published"))
    .filter((post) => !needle || `${post.subject} ${post.slug} ${post.labels.join(" ")}`.toLowerCase().includes(needle))
    .sort((a, b) => (order === "titulo" ? a.subject.localeCompare(b.subject, "pt-BR") : order === "antigos" ? time(a) - time(b) : time(b) - time(a)));
  const current = rows.find((post) => post.id === picked) ?? rows[0];

  const toggle = (id: string) => { setMenu(menu === id ? null : id); setConfirming(null); setFailed(false); };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key === "/" && !/^(input|textarea|select)$/i.test(target?.tagName ?? "") && !target?.isContentEditable) {
        event.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const moveFocus = (event: ReactKeyEvent<HTMLUListElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {return;}
    const links = [...(list.current?.querySelectorAll<HTMLAnchorElement>("a[data-row]") ?? [])];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (at < 0) {return;}
    event.preventDefault();
    links[Math.min(links.length - 1, Math.max(0, at + (event.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };

  const pill = (live: boolean) => (
    <span className={`inline-flex flex-none items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${live ? "bg-signal/12 text-signal-soft" : "bg-[#fbbf24]/12 text-[#fbbf24]"}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${live ? "bg-signal" : "bg-[#fbbf24]"}`} />
      {live ? "Publicado" : "Rascunho"}
    </span>
  );
  const when = (post: Post) => (post.status === "published" ? `editado ${savedAgo(post.updatedAt)}` : `salvo ${savedAgo(post.updatedAt)}`);

  const actions = (post: Post) => (
    <div role="group" aria-label="Ações" className="border-line bg-card/80 mx-3 mb-3 flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5 text-[13px]">
      <Link to="/escrever/$id" params={{ id: post.id }} className="border-line-3 inline-flex h-9 items-center rounded-lg border px-3.5">Abrir no editor</Link>
      {post.status === "published" ? <Link to="/posts/$slug" params={{ slug: post.slug }} search={{}} className="border-line-3 inline-flex h-9 items-center rounded-lg border px-3.5">Ver no site</Link> : null}
      {confirming === post.id ? (
        <>
          <button
            type="button"
            data-agent-confirm="Exclui o post definitivamente"
            onClick={() => remove.mutate({ id: post.id }, { onSuccess: () => { setMenu(null); setConfirming(null); }, onError: () => setFailed(true) })}
            className="inline-flex h-9 items-center rounded-lg bg-destructive px-3.5 font-semibold text-white"
          >Confirmar exclusão</button>
          <button type="button" onClick={() => setConfirming(null)} className="text-dim h-9 px-2">Cancelar</button>
        </>
      ) : (
        <button type="button" onClick={() => setConfirming(post.id)} className="h-9 px-2 text-[#f87171] hover:underline">Excluir</button>
      )}
      {failed ? <span role="alert" className="text-destructive text-xs">Não foi possível excluir agora.</span> : null}
    </div>
  );

  const tabs: Array<[Tab, string, number]> = [["rascunhos", "Rascunhos", drafts.length], ["publicados", "Publicados", publishedCount], ["todos", "Todos", data.items.length]];

  return (
    <div className="font-ui relative isolate flex min-h-full flex-col text-sm xl:h-full">
      <AmbientBackground />
      <header data-ambient-inset className="border-line flex flex-none items-center gap-3 border-b px-5 py-3">
        <span className="md:hidden"><MenuButton /></span>
        <h1 className="font-display m-0 flex-1 text-[22px] font-extrabold">Rascunhos <span className="text-dim text-sm font-normal">{drafts.length}</span></h1>
        <Link to="/escrever" data-press className="bg-cta inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">
          <PathIcon d="M12 5v14M5 12h14" size={16} strokeWidth={2.2} />Escrever post
        </Link>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-4 p-4 xl:grid-cols-[minmax(380px,460px)_minmax(0,1fr)] xl:gap-5 xl:p-5">
        <section aria-label="Lista" className="border-line bg-card/70 flex min-h-0 flex-col overflow-hidden rounded-2xl border backdrop-blur-sm">
          <div className="border-line flex flex-none flex-col gap-3 border-b p-3.5">
            <div role="tablist" aria-label="Mostrar" className="bg-row-hover/60 flex gap-1 rounded-xl p-1">
              {tabs.map(([id, text, n]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => { setTab(id); setPicked(null); }}
                  className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition-colors ${tab === id ? "bg-card text-foreground shadow-sm" : "text-dim hover:[@media(hover:hover)]:text-foreground"}`}
                >
                  {text}<span className="text-faint text-xs font-medium">{n}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Buscar nos posts</span>
                <PathIcon d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3" size={15} className="text-faint pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
                <input
                  ref={search}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar título, endereço ou tema"
                  className="border-line-3 placeholder:text-faint bg-background/40 h-9 w-full rounded-lg border pr-8 pl-9 text-[13px] outline-none focus-visible:border-signal"
                />
                <kbd aria-hidden="true" className="border-line text-faint pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border px-1.5 text-[10px]">/</kbd>
              </label>
              <select
                aria-label="Ordem"
                value={order}
                onChange={(event) => setOrder(event.target.value as Order)}
                className="border-line-3 bg-background/40 h-9 flex-none rounded-lg border px-2 text-[13px] outline-none focus-visible:border-signal"
              >
                {Object.entries(ORDERS).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
              </select>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {rows.length === 0 ? (
              <div className="px-7 py-14 text-center" data-testid={tab === "rascunhos" && !needle ? "drafts-empty" : "list-empty"}>
                <div className="mb-3.5 flex justify-center"><BotAvatar size={80} state="waiting" /></div>
                <h2 className="font-display m-0 mb-1.5 text-lg font-extrabold">{needle ? "Nada encontrado" : tab === "publicados" ? "Nada publicado ainda" : "Nenhum rascunho"}</h2>
                <p className="text-dim m-0 leading-relaxed">{needle ? `Nenhum post com “${query.trim()}”.` : "Escreva um post novo: ele fica aqui, salvo sozinho, até você publicar."}</p>
              </div>
            ) : (
              <ul ref={list} onKeyDown={moveFocus} className="m-0 list-none p-0">
                {rows.map((post) => {
                  const live = post.status === "published";
                  const on = current?.id === post.id;
                  return (
                    <li key={post.id} className={`border-line border-b last:border-b-0 ${on ? "xl:bg-row-hover/70" : ""}`}>
                      <div className="flex items-center gap-1 pr-2">
                        <Link
                          data-row
                          to="/escrever/$id"
                          params={{ id: post.id }}
                          onMouseEnter={() => setPicked(post.id)}
                          onFocus={() => setPicked(post.id)}
                          className="min-w-0 flex-1 px-4 py-3 outline-none focus-visible:bg-row-hover hover:[@media(hover:hover)]:bg-row-hover"
                        >
                          <b className="font-display block truncate text-[15px] font-extrabold">{post.subject}</b>
                          <span className="text-dim mt-1.5 flex items-center gap-2 text-xs">
                            {pill(live)}
                            <span className="truncate">{live ? `/posts/${post.slug} · ` : ""}{when(post)}</span>
                          </span>
                        </Link>
                        <button
                          type="button"
                          aria-label={`Mais ações para ${post.subject}`}
                          aria-expanded={menu === post.id}
                          onClick={() => toggle(post.id)}
                          className="text-dim flex size-9 flex-none items-center justify-center rounded-lg hover:[@media(hover:hover)]:bg-row-hover"
                        >
                          <PathIcon d="M5 12h.01M12 12h.01M19 12h.01" size={20} strokeWidth={3} />
                        </button>
                      </div>
                      {menu === post.id ? actions(post) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <p className="text-dim border-line bg-row-hover/30 m-0 flex-none border-t px-4 py-2.5 text-xs leading-relaxed">
            {rows.length} {rows.length === 1 ? "post" : "posts"} · rascunhos não aparecem para visitantes <span className="text-faint hidden xl:inline">· ↑ ↓ para percorrer</span>
          </p>
        </section>

        <aside aria-label="Prévia" className="border-line bg-card/70 hidden min-h-0 overflow-y-auto rounded-2xl border backdrop-blur-sm xl:block">
          {current ? <Preview post={current} pill={pill} /> : (
            <div className="text-dim flex h-full min-h-[260px] items-center justify-center px-8 text-center">Escolha um post na lista para ver o resumo aqui.</div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Preview({ post, pill }: { post: { id: string; slug: string; subject: string; excerpt: string; labels: Array<string>; cover: string | null; status: string; updatedAt: unknown; publishedAt: string | null; attachmentCount: number }; pill: (live: boolean) => ReactNode }) {
  const live = post.status === "published";
  const facts: Array<[string, string]> = [
    ["Endereço", `/posts/${post.slug}`],
    [live ? "Editado" : "Salvo", savedAgo(post.updatedAt)],
    ...(post.publishedAt ? [["Publicado em", dayOf(post.publishedAt)] as [string, string]] : []),
    ["Anexos", post.attachmentCount === 0 ? "nenhum" : String(post.attachmentCount)],
  ];
  return (
    <article className="flex min-h-full flex-col">
      {post.cover ? <img src={post.cover} alt="" className="border-line h-48 w-full flex-none border-b object-cover" /> : null}
      <div className="flex flex-1 flex-col gap-5 p-7">
        <div>
          <div className="mb-3">{pill(live)}</div>
          <h2 className="font-display m-0 text-[28px] leading-tight font-extrabold text-balance">{post.subject}</h2>
        </div>
        {post.excerpt ? <p className="text-dim m-0 max-w-[640px] text-[15px] leading-relaxed">{post.excerpt}</p> : <p className="text-faint m-0 italic">Ainda sem texto.</p>}
        {post.labels.length > 0 ? (
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {post.labels.map((label) => <li key={label} className="border-line text-dim rounded-full border px-2.5 py-0.5 text-xs">#{label}</li>)}
          </ul>
        ) : null}
        <dl className="border-line m-0 grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-5 text-[13px]">
          {facts.map(([term, value]) => (
            <div key={term} className="min-w-0">
              <dt className="text-faint mb-0.5 text-[11px] font-semibold tracking-[0.08em] uppercase">{term}</dt>
              <dd className="m-0 truncate">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex flex-wrap gap-2.5 pt-2">
          <Link to="/escrever/$id" params={{ id: post.id }} data-press className="bg-cta inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white active:scale-[0.97]">
            {live ? "Editar" : "Continuar escrevendo"} <span aria-hidden="true">→</span>
          </Link>
          {live ? <Link to="/posts/$slug" params={{ slug: post.slug }} search={{}} className="border-line-3 inline-flex h-10 items-center rounded-xl border px-4 text-sm">Ver no site</Link> : null}
        </div>
      </div>
    </article>
  );
}
