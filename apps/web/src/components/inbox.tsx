import { useHotkey } from "@tanstack/react-hotkeys";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { BotAvatar } from "@/components/bot-avatar";
import { FirstVisitSheets } from "@/components/first-visit-sheets";
import { BottomNav, MenuButton } from "@/components/mobile-nav";
import { FilterSheet } from "@/components/mobile-sheets";
import type { Sort } from "@/components/mobile-sheets";
import { ICON, PathIcon } from "@/components/path-icon";
import { EmptyListState, btnGhost } from "@/components/states";
import { SwipeRow } from "@/components/swipe-row";
import { archive, toggleStar, unarchive, useOnline, useTriage } from "@/lib/list-state";
import { LABEL_COLORS, mockAttachments } from "@/lib/mock";
import { useReadLater } from "@/lib/library";
import type { Vista } from "@/lib/library";
import { dayOf, listPostsOptions, usePosts } from "@/lib/posts";
import type { Post } from "@/lib/posts";
import { useReadSlugs } from "@/lib/read-state";
import { useDrawerOpen } from "@/lib/drawer";
import { useHelpOpen } from "@/lib/help-panel";
import { AmbientBackground } from "@/components/ambient";
import { openSearch, useSearchOpen } from "@/lib/search-panel";
import { shortDay } from "@/lib/dates";
import { useTRPC } from "@/utils/trpc";

const chip = "border-line-3 text-soft rounded-full border px-2 py-px text-[11px] whitespace-nowrap";

/** One row of the list (design 01 / 07): sender and date, subject, preview, labels and attachments. */
function Row({
  post,
  selected,
  unread,
  label,
  bottomNav,
  offline,
  saved,
  colorOf,
  vista,
}: {
  post: Post;
  vista?: Vista;
  selected: boolean;
  unread: boolean;
  label?: string;
  bottomNav?: boolean;
  offline?: boolean;
  saved?: boolean;
  /** The dot colour of a label, the same one the sidebar gives it. */
  colorOf?: (label: string) => string;
}) {
  const attachments = mockAttachments(post.slug).length;
  return (
    <Link
      to="/posts/$slug"
      params={{ slug: post.slug }}
      search={{ label, vista }}
      aria-current={selected ? "page" : undefined}
      data-unread={unread || undefined}
      className={`border-line flex flex-col gap-1 px-4 py-4 max-md:border-b-0 md:border-b md:py-3.5 ${
        offline && !saved ? "opacity-55" : ""
      } ${
        selected ? "bg-selected border-l-signal border-l-[3px]" : "hover:[@media(hover:hover)]:bg-row-hover"
      }`}
    >
      <div className="flex items-center gap-2">
        {unread ? <span role="img" aria-label="Não lido" className="bg-signal size-2 shrink-0 rounded-full" /> : null}
        <b className="min-w-0 flex-1 truncate font-semibold">{post.from}</b>
        <span className="text-dim shrink-0 text-xs whitespace-nowrap tabular-nums">{shortDay(post.date)}</span>
      </div>
      <div className="min-w-0 truncate font-semibold">{post.subject}</div>
      <div className={`text-dim line-clamp-2 leading-normal [overflow-wrap:anywhere] ${bottomNav ? "text-[13px]" : "text-xs"}`}>{post.preview}</div>
      {offline ? (
        <div className="text-dim mt-0.5 flex items-center gap-1.5 text-xs md:hidden">
          <span className={`size-1.5 rounded-full ${saved ? "bg-signal" : "bg-faint"}`} />
          {saved ? "salvo" : "não baixado"}
          {saved ? null : <span className="text-faint">· Precisa de conexão</span>}
        </div>
      ) : null}
      {post.labels.length > 0 || attachments > 0 ? (
        <div className="mt-0.5 flex items-center gap-1.5 md:flex">
          {post.labels.slice(0, 3).map((l) => (
            <span key={l} className={`${chip} hidden md:inline`}>
              {l}
            </span>
          ))}
          {/* Phone (board 07): a coloured dot and the label, no frame. */}
          {post.labels.slice(0, 2).map((l) => (
            <span key={`dot-${l}`} className="text-dim inline-flex items-center gap-[5px] text-xs md:hidden">
              <span className="size-1.5 flex-none rounded-full" style={{ background: colorOf?.(l) ?? "#737373" }} />
              {l}
            </span>
          ))}
          {attachments > 0 ? (
            <span className="text-dim hidden items-center gap-1 text-xs md:flex">
              <PathIcon d={ICON.clip} size={13} strokeWidth={2} />
              {attachments}
            </span>
          ) : null}
        </div>
      ) : null}
    </Link>
  );
}

export function Inbox({
  label,
  vista,
  slug,
  shortcuts = true,
  panelOpen = false,
  children,
}: {
  label?: string;
  /** One of the sidebar's views (board 01): only unread, starred or saved-for-later posts. */
  vista?: Vista;
  slug?: string;
  /** Off while something sits over the list and owns the keyboard but not Esc (the compose window). */
  shortcuts?: boolean;
  /** A sheet is open over the page (attachment, actions): it owns every key, Esc included. */
  panelOpen?: boolean;
  children: ReactNode;
}) {
  const { data: posts } = usePosts();
  const read = useReadSlugs();
  const later = useReadLater();
  const triage = useTriage();
  const labels = [...new Set(posts.flatMap((p) => p.labels))];
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);
  const [term, setTerm] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [filters, setFilters] = useState(false);
  const searchField = useRef<HTMLInputElement>(null);

  const needle = term.trim().toLowerCase();
  const data = posts
    .filter((p) => !triage.isArchived(p.slug))
    .filter((p) => (label ? p.labels.includes(label) : true))
    .filter((p) => (unreadOnly ? !read.has(p.slug) : true))
    .filter((p) => (starredOnly ? triage.isStarred(p.slug) : true))
    .filter((p) => (vista === "nao-lidas" ? !read.has(p.slug) : vista === "favoritos" ? triage.isStarred(p.slug) : vista === "ler-depois" ? later.has(p.slug) : true))
    .filter((p) => (needle ? `${p.subject} ${p.preview}`.toLowerCase().includes(needle) : true));
  const navigate = useNavigate();
  const router = useRouter();
  const online = useOnline();
  const [undo, setUndo] = useState<string | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(undoTimer.current), []);
  const doArchive = (slug: string) => {
    archive(slug);
    setUndo(slug);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 5000);
  };

  // Pull to refresh (board 43): a finger at the top of the list pulls it down and lets go.
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const pullStart = useRef<{ x: number; y: number; vertical: boolean | null } | null>(null);
  const pullRef = useRef(0);
  const queryClient = useQueryClient();
  const trpc = useTRPC();
  const setPullBoth = (v: number) => {
    pullRef.current = v;
    setPull(v);
  };
  const list = useRef<HTMLUListElement>(null);
  const PULL_AT = 64;
  const refresh = async () => {
    setRefreshing(true);
    // The loader only reads the cache (60 s fresh), so the list query itself has to be refetched.
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: listPostsOptions(trpc).queryKey }).then(() => router.invalidate()),
      new Promise((r) => setTimeout(r, 900)),
    ]);
    setRefreshing(false);
  };

  // The list only sorts, so it is a plain sort, not a table (docs: decision 16, ADR 0018).
  const rows = [...data]
    .sort((a, b) => (sort === "old" ? a.date.localeCompare(b.date) : sort === "short" ? a.preview.length - b.preview.length : b.date.localeCompare(a.date)))
    .map((original) => ({ id: original.slug, original }));
  // On phones the list and the reading pane are separate screens (H11).
  const reading = slug !== undefined;
  const index = rows.findIndex((r) => r.original.slug === slug);
  const open = (i: number) => {
    const row = rows[i];
    if (row) {void navigate({ to: "/posts/$slug", params: { slug: row.original.slug }, search: { label, vista } });}
  };
  // While a panel (search, help, drawer) or the compose window is open, the list's keys stand down:
  // they would change the page under it.
  // All three hooks run every time (a short-circuit would change the hook order between renders).
  const searchOpen = useSearchOpen();
  const helpOpen = useHelpOpen();
  const drawerOpen = useDrawerOpen();
  const owned = searchOpen || helpOpen || drawerOpen || panelOpen || filters;
  const covered = owned || !shortcuts;
  useHotkey("J", () => open(index < 0 ? 0 : Math.min(index + 1, rows.length - 1)), { enabled: !covered, meta: { name: "Próximo e-mail" } });
  useHotkey("K", () => open(Math.max(index - 1, 0)), { enabled: !covered, meta: { name: "E-mail anterior" } });
  // Esc stays on while the compose window is open (it closes by going home); a panel owns it otherwise.
  useHotkey("Escape", () => void navigate({ to: "/", search: { label, vista } }), { enabled: !owned, meta: { name: "Voltar à lista" } });
  useHotkey("/", () => searchField.current?.focus(), { enabled: !covered, preventDefault: true, meta: { name: "Buscar nesta lista" } });

  const colorOf = (l: string) => LABEL_COLORS[Math.max(labels.indexOf(l), 0) % LABEL_COLORS.length]!;
  const unreadCount = posts.filter((p) => !triage.isArchived(p.slug) && !read.has(p.slug)).length;
  // The phone tabs (board 07): Todos, Não lidas and Favoritos. They drive the same two filters as the sheet.
  const tab = unreadOnly ? "unread" : starredOnly ? "starred" : "all";
  const pickTab = (t: "all" | "unread" | "starred") => {
    setUnreadOnly(t === "unread");
    setStarredOnly(t === "starred");
  };
  const today = dayOf(new Date().toISOString());
  const groupOf = (day: string) => {
    const age = (Date.parse(today) - Date.parse(day)) / 86_400_000;
    return age <= 0 ? "Hoje" : age <= 7 ? "Esta semana" : "Mais antigos";
  };
  const filterChip = (active: boolean, mobile: boolean) =>
    `rounded-full border whitespace-nowrap ${mobile ? "px-3.5 py-1.5 text-[13px]" : "px-2.5 py-[3px] text-xs"} ${
      active ? "border-signal text-signal-soft" : "border-line-3 text-soft"
    }`;

  return (
    <div className="font-ui flex h-full min-h-0 text-sm">
      <section
        aria-label="Lista de posts"
        className={`border-line relative min-w-0 flex-none flex-col border-r md:flex md:w-[340px] ${reading ? "hidden" : "flex w-full"}`}
      >
        {/* desktop header */}
        <header className="border-line hidden items-center gap-2 border-b px-4 py-3.5 md:flex">
          <h2 className="font-display m-0 flex-1 text-lg font-extrabold">Caixa de entrada</h2>
          <label className="text-dim flex cursor-pointer items-center gap-2 text-xs">
            Não lidos
            <button
              type="button"
              role="switch"
              aria-checked={unreadOnly}
              aria-label="Mostrar só não lidos"
              onClick={() => setUnreadOnly((v) => !v)}
              className={`relative inline-block h-[18px] w-[30px] rounded-[9px] transition-colors ${unreadOnly ? "bg-cta" : "bg-line-3"}`}
            >
              <span className={`absolute top-0.5 left-0.5 size-3.5 rounded-full bg-foreground transition-transform duration-150 ${unreadOnly ? "translate-x-3" : ""}`} />
            </button>
          </label>
        </header>
        {/* phone header */}
        <header className="flex items-center gap-1 px-2 pt-2.5 pb-1 md:hidden">
          <MenuButton />
          <span className="flex-1" />
          <button
            type="button"
            onClick={() => setFilters(true)}
            aria-label="Filtrar e ordenar"
            aria-haspopup="dialog"
            className="flex size-11 items-center justify-center rounded-xl"
          >
            <PathIcon d="M4 6h16M7 12h10M10 18h4" size={22} />
          </button>
        </header>

        {/* search */}
        <div className="hidden px-4 pt-2.5 md:block">
          <label className="border-line-2 bg-field text-dim flex h-9 items-center gap-2 rounded-lg border px-2.5">
            <PathIcon d={ICON.search} size={16} strokeWidth={2} />
            <input
              ref={searchField}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Buscar nesta lista"
              aria-label="Buscar nesta lista"
              className="placeholder:text-dim min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none"
            />
            <kbd className="border-line-3 rounded-sm border px-1.5 py-px font-ui text-[11px]">/</kbd>
          </label>
        </div>
        <div className="px-4 pb-2.5 md:hidden">
          <h1 className="font-display m-0 mb-2 text-[26px] leading-[1.1] font-extrabold">Caixa de entrada</h1>
          <button
            type="button"
            onClick={openSearch}
            disabled={!online}
            className="border-line-2 bg-field text-dim flex h-11 w-full items-center gap-2 rounded-xl border px-3 text-left text-base"
          >
            <PathIcon d={ICON.search} strokeWidth={2} />
            {online ? "Buscar em tudo" : "Busca indisponível sem conexão"}
          </button>
        </div>
        {!online ? (
          <div role="status" className="bg-warn-bg border-warn-line text-warn-soft mx-4 mb-2.5 flex items-center gap-2.5 rounded-[10px] border px-3 py-2.5 text-[13px] leading-snug md:hidden">
            <PathIcon d="M3 3l18 18M7 18a5 5 0 01-.5-9.9A6 6 0 0116 7M19 18a4 4 0 00.6-7.9" size={18} strokeWidth={2} />
            <span className="flex-1">Sem conexão. Mostrando o que está salvo neste aparelho.</span>
          </div>
        ) : null}

        {/* label chips */}
        <div className="no-scrollbar border-line flex gap-1.5 overflow-x-auto border-b px-4 pb-3 md:py-2.5 max-md:hidden">
          <Link to="/" search={{}} activeOptions={{ exact: true, includeSearch: true }} className={`${filterChip(!label, false)} hidden md:inline-block`}>
            todos
          </Link>
          {labels.map((l) => (
            <Link key={l} to="/" search={{ label: l }} className={`${filterChip(label === l, false)} hidden md:inline-block`}>
              {l}
            </Link>
          ))}
        </div>
        {/* phone tabs (board 07) */}
        <div role="tablist" className="border-line flex gap-5 border-b px-4 md:hidden">
          {([["all", "Todos"], ["unread", "Não lidas"], ["starred", "Favoritos"]] as const).map(([id, text]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => pickTab(id)}
              className={`-mb-px flex min-h-11 items-center gap-1.5 border-b-2 text-sm ${tab === id ? "border-signal font-semibold" : "text-dim border-transparent"}`}
            >
              {text}
              {id === "unread" ? <span className="text-faint text-xs font-normal">{unreadCount}</span> : null}
            </button>
          ))}
          {label ? (
            <Link to="/" search={{}} className="text-signal-soft ml-auto flex min-h-11 items-center gap-1 text-xs">
              {label} <PathIcon d={ICON.close} size={12} strokeWidth={2} />
            </Link>
          ) : null}
        </div>

        {refreshing || pull > 0 ? (
          <div
            aria-live="polite"
            className="bg-side border-line text-soft flex shrink-0 items-center justify-center gap-3 overflow-hidden border-b text-sm md:hidden"
            style={{ height: refreshing ? 76 : Math.min(pull, 76), transition: pullStart.current === null ? "height 200ms cubic-bezier(.23,1,.32,1)" : "none" }}
          >
            <BotAvatar size={40} state={refreshing ? "working" : "idle"} />
            {refreshing ? "Atualizando…" : pull >= PULL_AT ? "Solte para atualizar" : "Puxe para atualizar"}
          </div>
        ) : null}
        <ul
          ref={list}
          onTouchStart={(e) => {
            if (online && !refreshing && (list.current?.scrollTop ?? 1) <= 0) {pullStart.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY, vertical: null };}
          }}
          onTouchMove={(e) => {
            const s = pullStart.current;
            if (s === null) {return;}
            const dx = e.touches[0]!.clientX - s.x;
            const dy = e.touches[0]!.clientY - s.y;
            if (s.vertical === null && Math.hypot(dx, dy) > 8) {s.vertical = dy > 0 && Math.abs(dy) > Math.abs(dx);}
            if (!s.vertical) {return;}
            setPullBoth(dy > 0 ? dy * 0.5 : 0);
          }}
          onTouchEnd={() => {
            if (pullStart.current === null) {return;}
            pullStart.current = null;
            const fire = pullRef.current >= PULL_AT;
            setPullBoth(0);
            if (fire) {void refresh();}
          }}
          className="border-line max-md:border-t min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
        >
          {rows.length === 0 ? (
            <li>
              <EmptyListState
                label={label}
                onClear={
                  label || unreadOnly || needle ? (
                    <Link to="/" search={{}} onClick={() => { setUnreadOnly(false); setTerm(""); }} className={btnGhost}>
                      Limpar filtro
                    </Link>
                  ) : null
                }
              />
            </li>
          ) : null}
          {rows.map((row, i) => (
            <li key={row.id}>
              {sort === "recent" && (i === 0 || groupOf(row.original.date) !== groupOf(rows[i - 1]!.original.date)) ? (
                <div className="text-faint bg-background px-4 pt-2 pb-1 text-[11px] tracking-[0.06em] uppercase md:hidden">{groupOf(row.original.date)}</div>
              ) : null}
              <div className="md:hidden">
                <SwipeRow
                  starred={triage.isStarred(row.original.slug)}
                  onStar={() => toggleStar(row.original.slug)}
                  onArchive={() => doArchive(row.original.slug)}
                >
                  <Row
                    post={row.original}
                    selected={false}
                    unread={!read.has(row.original.slug)}
                    label={label}
                    vista={vista}
                    bottomNav
                    offline={!online}
                    saved={i < 2}
                    colorOf={colorOf}
                  />
                </SwipeRow>
              </div>
              <div className="max-md:hidden">
                <Row post={row.original} selected={row.original.slug === slug} unread={!read.has(row.original.slug)} label={label} vista={vista} />
              </div>
            </li>
          ))}
        </ul>
        {undo ? (
          <div role="status" className="bg-snack border-line-3 absolute inset-x-3 bottom-[88px] z-10 flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm shadow-[0_12px_30px_rgba(0,0,0,.5)] md:hidden">
            <span className="text-signal-soft flex"><PathIcon d={ICON.archive} size={18} strokeWidth={2} /></span>
            <span className="flex-1">Post arquivado</span>
            <button
              type="button"
              onClick={() => { unarchive(undo); setUndo(null); }}
              className="text-signal-soft min-h-11 px-2 font-semibold"
            >
              Desfazer
            </button>
          </div>
        ) : null}
        <div className="md:hidden">
          <BottomNav />
        </div>
      </section>
      <FirstVisitSheets />
      <FilterSheet
        open={filters}
        onClose={() => setFilters(false)}
        labels={[...posts.flatMap((p) => p.labels).reduce((m, l) => m.set(l, (m.get(l) ?? 0) + 1), new Map<string, number>())]}
        label={label}
        onLabel={(l) => void navigate({ to: "/", search: { label: l } })}
        sort={sort}
        onSort={setSort}
        unreadOnly={unreadOnly}
        onUnreadOnly={setUnreadOnly}
        count={rows.length}
        onClear={() => { setSort("recent"); setUnreadOnly(false); void navigate({ to: "/", search: {} }); }}
      />

      <main className={`relative isolate min-w-0 flex-1 flex-col overflow-y-auto md:flex ${reading ? "flex" : "hidden"}`}>
        <AmbientBackground />
        {children}
      </main>
    </div>
  );
}
