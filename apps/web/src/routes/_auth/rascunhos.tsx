import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import type { KeyboardEvent as ReactKeyEvent, ReactNode } from "react";
import { Suspense, useEffect, useRef, useState } from "react";

import { MultiCheckedFaceted } from "@portfolio/ui/components/extensions/multi-checked-faceted";
import { DropdownMenu, DropdownMenuContent, DropdownMenuContextTrigger, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@portfolio/ui/components/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@portfolio/ui/components/select";
import { Skeleton } from "@portfolio/ui/components/skeleton";
import { toast } from "@portfolio/ui/components/toast";

import { AmbientBackground } from "@/components/layout/ambient";
import { BotAvatar } from "@/components/ui/bot-avatar";
import { MenuButton } from "@/components/layout/mobile-nav";
import { DeletePostDialog } from "@/components/posts/delete-post-dialog";
import { DraftSwipeRow } from "@/components/posts/draft-swipe-row";
import { ICON, PathIcon } from "@/components/ui/path-icon";
import { PeriodFilter } from "@/components/posts/period-filter";
import { MarkdownBody } from "@/components/ui/markdown";
import { ListSkeleton } from "@/components/ui/states";
import { dayOf } from "@/lib/posts";
import { useT } from "@/i18n/react";
import { createTranslate } from "@/i18n/translate";
import type { TextKey, Translate } from "@/i18n/translate";
import { ADMIN_LIST_LIMIT, usePostMutations, useAdminPost, useAdminPosts } from "@/lib/posts-admin";

export const Route = createFileRoute("/_auth/rascunhos")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("drafts.title") }] }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(
      context.trpc.post.adminList.queryOptions({ limit: ADMIN_LIST_LIMIT }),
    ),
  pendingComponent: DraftsPending,
  component: Drafts,
});

function DraftsPending() {
  const t = useT();
  return (
    <div className="font-ui text-sm" aria-label={t("drafts.loading")}>
      <header className="border-line border-b px-5 py-3.5"><h1 className="font-display m-0 text-[22px] font-extrabold">{t("drafts.title")}</h1></header>
      <ListSkeleton />
    </div>
  );
}

/** "agora", "há 2 min", "há 3 h", "ontem", "há 5 dias", then the date. */
function savedAgo(t: Translate, updatedAt: unknown) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(updatedAt as string).getTime()) / 60_000));
  if (minutes < 1) {return t("drafts.now");}
  if (minutes < 60) {return t("drafts.minutesAgo", minutes);}
  const hours = Math.round(minutes / 60);
  if (hours < 24) {return t("drafts.hoursAgo", hours);}
  const days = Math.round(hours / 24);
  if (days === 1) {return t("drafts.yesterday");}
  return days < 30 ? t("drafts.daysAgo", days) : t("drafts.onDate", dayOf(updatedAt as string));
}

const PENCIL = "M4 20l1-5L16 4l4 4L9 19z";
const EXTERNAL = "M14 3h7v7M10 14L21 3M21 14v5a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h5";
const TRASH = "M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6";

type Tab = "todos" | "rascunhos" | "publicados";
type Order = "recentes" | "antigos" | "titulo";
/** Whether a post was touched inside the period; both ends are inclusive local days (yyyy-mm-dd), either may be open. */
function inPeriod(updatedAt: unknown, de: string | undefined, ate: string | undefined) {
  const at = new Date(updatedAt as string).getTime();
  if (de && at < new Date(`${de}T00:00:00`).getTime()) {return false;}
  if (ate && at > new Date(`${ate}T23:59:59.999`).getTime()) {return false;}
  return true;
}
const ORDERS: Record<Order, TextKey> = { recentes: "drafts.orderRecent", antigos: "drafts.orderOld", titulo: "drafts.orderTitle" };

// The author's workshop on one screen: a filterable list on the left (tabs, search, order) and the post
// under the pointer or the keyboard focus on the right, with its excerpt, labels and what can be done.
// Below xl there is no room for the second column: the list takes the width and the "⋯" menu has the actions.
function Drafts() {
  const t = useT();
  const { data } = useAdminPosts();
  const { remove } = usePostMutations();
  type Post = (typeof data.items)[number];
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState<string | null>(null);
  /** The row whose swipe buttons are open (one at a time), and the post a full swipe is asking to delete. */
  const [swiped, setSwiped] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; subject: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("rascunhos");
  const [order, setOrder] = useState<Order>("recentes");
  const [query, setQuery] = useState("");
  const [themes, setThemes] = useState<Array<string>>([]);
  const [range, setRange] = useState<{ de?: string; ate?: string }>({});
  const [picked, setPicked] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const drafts = data.items.filter((post) => post.status !== "published");
  const publishedCount = data.items.length - drafts.length;
  const time = (post: Post) => new Date(post.updatedAt as string).getTime();
  const needle = query.trim().toLowerCase();
  const rows = data.items
    .filter((post) => (tab === "todos" ? true : tab === "publicados" ? post.status === "published" : post.status !== "published"))
    .filter((post) => themes.length === 0 || themes.some((theme) => post.labels.includes(theme)))
    .filter((post) => inPeriod(post.updatedAt, range.de, range.ate))
    .filter((post) => !needle || `${post.subject} ${post.slug} ${post.labels.join(" ")}`.toLowerCase().includes(needle))
    .sort((a, b) => (order === "titulo" ? a.subject.localeCompare(b.subject, "pt-BR") : order === "antigos" ? time(a) - time(b) : time(b) - time(a)));
  const counts = new Map<string, number>();
  for (const post of data.items) {for (const label of post.labels) {counts.set(label, (counts.get(label) ?? 0) + 1);}}
  const themeOptions = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR")).map(([id, count]) => ({ id, label: `#${id}`, count }));
  const filtered = themes.length > 0 || range.de !== undefined || range.ate !== undefined || needle !== "";
  const clear = () => { setThemes([]); setRange({}); setQuery(""); setPicked(null); };
  const current = rows.find((post) => post.id === picked) ?? rows[0];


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
      {live ? t("drafts.published") : t("drafts.draft")}
    </span>
  );
  const when = (post: Post) => (post.status === "published" ? t("drafts.editedAgo", savedAgo(t, post.updatedAt)) : t("drafts.savedAgo", savedAgo(t, post.updatedAt)));

  // One menu per row, opened by the "⋯" button or by a right-click (a long press on the phone). Deleting takes two steps inside it.
  const rowMenu = (post: Post, children: ReactNode) => {
    const live = post.status === "published";
    return (
      <DropdownMenu onOpenChange={(open) => { if (!open) { setConfirming(null); setFailed(false); } }}>
        <DropdownMenuContextTrigger className="flex items-center gap-1 pr-2">
          {children}
          <DropdownMenuTrigger
            aria-label={t("drafts.moreActions", post.subject)}
            className="text-dim hover:[@media(hover:hover)]:bg-row-hover hover:[@media(hover:hover)]:text-foreground data-popup-open:bg-row-hover data-popup-open:text-foreground flex size-11 flex-none items-center justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-signal/60"
          >
            <PathIcon d="M5 12h.01M12 12h.01M19 12h.01" size={20} strokeWidth={3} />
          </DropdownMenuTrigger>
        </DropdownMenuContextTrigger>
        <DropdownMenuContent align="end" sideOffset={6} className="w-64 rounded-xl p-1.5 text-[13px]">
          <div className="flex flex-col gap-1.5 px-2.5 pt-2 pb-2.5">
            <b className="font-display line-clamp-2 text-sm leading-snug font-extrabold">{post.subject}</b>
            <span className="text-dim flex items-center gap-2 text-xs">{pill(live)}<span className="truncate">{when(post)}</span></span>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="min-h-10 gap-2.5 px-2.5 text-[13px]" onSelect={() => navigate({ to: "/escrever/$id", params: { id: post.id } })}>
            <PathIcon d={PENCIL} size={16} />{live ? t("drafts.editPost") : t("drafts.continueWriting")}
          </DropdownMenuItem>
          {live ? (
            <>
              <DropdownMenuItem className="min-h-10 gap-2.5 px-2.5 text-[13px]" onSelect={() => navigate({ to: "/posts/$slug", params: { slug: post.slug }, search: {} })}>
                <PathIcon d={EXTERNAL} size={16} />{t("drafts.viewOnSite")}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="min-h-10 gap-2.5 px-2.5 text-[13px]"
                onSelect={() => {
                  void navigator.clipboard.writeText(`${window.location.origin}/posts/${post.slug}`).then(
                    () => toast.success(t("drafts.linkCopied")),
                    () => toast.error(t("drafts.copyFailed")),
                  );
                }}
              >
                <PathIcon d={ICON.link} size={16} />Copiar link
              </DropdownMenuItem>
            </>
          ) : null}
          <DropdownMenuSeparator />
          {confirming === post.id ? (
            <div className="flex flex-col gap-1 px-1 pt-1 pb-0.5">
              <p className="text-dim m-0 px-1.5 pb-1 text-xs leading-relaxed">{t("drafts.deleteAsk")}</p>
              <DropdownMenuItem
                variant="destructive"
                closeOnSelect={false}
                className="min-h-10 justify-center gap-2 rounded-lg bg-red-500/10 px-2.5 text-[13px] font-semibold"
                data-agent-confirm="Exclui o post definitivamente"
                onSelect={() => remove.mutate({ id: post.id }, { onError: () => setFailed(true) })}
              >
                <PathIcon d={TRASH} size={16} />{t("drafts.confirmDelete")}
              </DropdownMenuItem>
              <DropdownMenuItem closeOnSelect={false} className="min-h-10 justify-center px-2.5 text-[13px]" onSelect={() => setConfirming(null)}>{t("drafts.cancel")}</DropdownMenuItem>
              {failed ? <p role="alert" className="text-destructive m-0 px-2 py-1 text-xs">{t("drafts.deleteFailed")}</p> : null}
            </div>
          ) : (
            <DropdownMenuItem variant="destructive" closeOnSelect={false} className="min-h-10 gap-2.5 px-2.5 text-[13px]" onSelect={() => setConfirming(post.id)}>
              <PathIcon d={TRASH} size={16} />Excluir
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const tabs: Array<[Tab, string, number]> = [["rascunhos", t("drafts.tabDrafts"), drafts.length], ["publicados", t("drafts.tabPublished"), publishedCount], ["todos", t("drafts.tabAll"), data.items.length]];

  return (
    <div className="font-ui relative isolate flex min-h-full flex-col text-sm xl:h-full">
      <AmbientBackground />
      <header data-ambient-inset className="border-line flex flex-none items-center gap-3 border-b px-5 py-3">
        <span className="md:hidden"><MenuButton /></span>
        <h1 className="font-display m-0 flex-1 text-[22px] font-extrabold">{t("drafts.title")} <span className="text-dim text-sm font-normal">{drafts.length}</span></h1>
        <Link to="/escrever" data-press className="bg-cta inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">
          <PathIcon d="M12 5v14M5 12h14" size={16} strokeWidth={2.2} />{t("drafts.writePost")}
        </Link>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-4 p-4 xl:grid-cols-[minmax(460px,560px)_minmax(0,1fr)] xl:gap-6 xl:p-6">
        <section aria-label={t("drafts.list")} className="border-line bg-card/70 flex min-h-0 flex-col overflow-hidden rounded-2xl border backdrop-blur-sm">
          <div className="border-line flex flex-none flex-col gap-4 border-b p-5">
            <div role="tablist" aria-label={t("drafts.show")} className="bg-row-hover/60 flex gap-1 rounded-xl p-1">
              {tabs.map(([id, text, n]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => { setTab(id); setPicked(null); }}
                  className={`flex h-9 flex-1 items-center justify-center gap-2 rounded-lg text-[13px] font-semibold transition-colors ${tab === id ? "bg-card text-foreground shadow-sm" : "text-dim hover:[@media(hover:hover)]:text-foreground"}`}
                >
                  {text}<span className="text-faint text-xs font-medium">{n}</span>
                </button>
              ))}
            </div>
            <label className="relative block">
              <span className="sr-only">{t("drafts.searchPosts")}</span>
              <PathIcon d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3" size={15} className="text-faint pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
              <input
                ref={search}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("drafts.searchPlaceholder")}
                className="border-line-3 placeholder:text-faint bg-background/40 h-10 w-full rounded-lg border pr-8 pl-9 text-[13px] outline-none focus-visible:border-signal"
              />
              <kbd aria-hidden="true" className="border-line text-faint pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border px-1.5 text-[10px]">/</kbd>
                          </label>
            <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)_minmax(0,1fr)] gap-2.5">
              <div className="min-w-0 [&_[data-slot=multi-checked-faceted]]:w-full [&_[data-slot=multi-checked-faceted]>button]:h-10! [&_[data-slot=multi-checked-faceted]>button]:rounded-lg! [&_[data-slot=multi-checked-faceted]>button]:border-solid! [&_[data-slot=multi-checked-faceted]>button]:border-line-3! [&_[data-slot=multi-checked-faceted]>button]:bg-background/40! [&_[data-slot=multi-checked-faceted]>button]:text-[13px]! [&_[data-slot=multi-checked-faceted]>button]:font-medium! [&_[data-slot=multi-checked-faceted]>button]:w-full [&_[data-slot=multi-checked-faceted]>button]:justify-start">
                <MultiCheckedFaceted title={t("drafts.themes")} options={themeOptions} value={themes} onChange={(next) => { setThemes(next); setPicked(null); }} />
              </div>
              <PeriodFilter compact className="min-w-0 [&>button]:h-10! [&>button]:rounded-lg! [&>button]:border-solid! [&>button]:border-line-3! [&>button]:bg-background/40! [&>button]:text-[13px]! [&>button]:font-medium!" de={range.de} ate={range.ate} onChange={(de, ate) => { setRange({ de, ate }); setPicked(null); }} />
              <Select value={order} onValueChange={(value) => setOrder((value as Order | null) ?? "recentes")} items={Object.entries(ORDERS).map(([value, label]) => ({ value, label: t(label) }))}>
                <SelectTrigger aria-label={t("drafts.order")} className="w-full h-10! rounded-lg! border-solid! border-line-3! bg-background/40! text-[13px]! font-medium!"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ORDERS).map(([id, text]) => <SelectItem key={id} value={id}>{t(text)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {filtered ? <button type="button" onClick={clear} className="text-signal-soft -mt-1 self-end text-xs font-semibold hover:underline">{t("drafts.clearFilters")}</button> : null}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {rows.length === 0 ? (
              <div className="px-7 py-14 text-center" data-testid={tab === "rascunhos" && !filtered ? "drafts-empty" : "list-empty"}>
                <div className="mb-3.5 flex justify-center"><BotAvatar size={80} state="waiting" /></div>
                <h2 className="font-display m-0 mb-1.5 text-lg font-extrabold">{filtered ? t("drafts.nothingFound") : tab === "publicados" ? t("drafts.nothingPublished") : t("drafts.noDrafts")}</h2>
                <p className="text-dim m-0 leading-relaxed">{filtered ? t("drafts.noMatch") : t("drafts.emptyHint")}</p>
              </div>
            ) : (
              <ul ref={list} onKeyDown={moveFocus} className="m-0 list-none p-0">
                {rows.map((post) => {
                  const live = post.status === "published";
                  const on = current?.id === post.id;
                  return (
                    <DraftSwipeRow
                      key={post.id}
                      open={swiped === post.id}
                      onOpenChange={(next) => setSwiped((now) => (next ? post.id : now === post.id ? null : now))}
                      onEdit={() => void navigate({ to: "/escrever/$id", params: { id: post.id } })}
                      onDelete={() => { setFailed(false); setDeleting({ id: post.id, subject: post.subject }); }}
                      highlighted={on}
                    >
                      {rowMenu(post, <Link
                          data-row
                          to="/escrever/$id"
                          params={{ id: post.id }}
                          onMouseEnter={() => setPicked(post.id)}
                          onFocus={() => setPicked(post.id)}
                          className="min-w-0 flex-1 px-5 py-4 outline-none focus-visible:bg-row-hover hover:[@media(hover:hover)]:bg-row-hover"
                        >
                          <b className="font-display block truncate text-[15px] font-extrabold">{post.subject}</b>
                          <span className="text-dim mt-2 flex items-center gap-2.5 text-xs">
                            {pill(live)}
                            <span className="truncate">{live ? `/posts/${post.slug} · ` : ""}{when(post)}</span>
                          </span>
                        </Link>)}
                    </DraftSwipeRow>
                  );
                })}
              </ul>
            )}
          </div>
          <p className="text-dim border-line bg-row-hover/30 m-0 flex-none border-t px-5 py-3 text-xs leading-relaxed">
            {t("drafts.count", rows.length)} <span className="text-faint hidden xl:inline">{t("drafts.navHint")}</span>
          </p>
        </section>

        <aside aria-label={t("drafts.preview")} className="border-line bg-card/70 hidden min-h-0 overflow-y-auto rounded-2xl border backdrop-blur-sm xl:block">
          {current ? <Preview post={current} pill={pill} /> : (
            <div className="text-dim flex h-full min-h-[260px] items-center justify-center px-8 text-center">{t("drafts.pickOne")}</div>
          )}
        </aside>
      </div>
      <DeletePostDialog
        subject={deleting?.subject ?? null}
        pending={remove.isPending}
        failed={failed}
        onCancel={() => { setDeleting(null); setSwiped(null); setFailed(false); }}
        onConfirm={() => {
          if (!deleting) {return;}
          remove.mutate({ id: deleting.id }, { onSuccess: () => { setDeleting(null); setSwiped(null); }, onError: () => setFailed(true) });
        }}
      />
    </div>
  );
}

type PreviewPost = { id: string; slug: string; subject: string; excerpt: string; labels: Array<string>; cover: string | null; status: string; updatedAt: unknown; publishedAt: string | null; attachmentCount: number };

/** The post as it will read: the whole text, so the right column is the post and not a card with empty space. */
function Preview({ post, pill }: { post: PreviewPost; pill: (live: boolean) => ReactNode }) {
  const t = useT();
  const live = post.status === "published";
  const facts: Array<[string, string]> = [
    [live ? t("drafts.factEdited") : t("drafts.factSaved"), savedAgo(t, post.updatedAt)],
    ...(post.publishedAt ? [[t("drafts.publishedOn"), dayOf(post.publishedAt)] as [string, string]] : []),
    [t("drafts.address"), `/posts/${post.slug}`],
    [t("drafts.attachments"), post.attachmentCount === 0 ? t("drafts.none") : String(post.attachmentCount)],
  ];
  return (
    <article className="flex min-h-full flex-col">
      <div className="border-line bg-card/90 sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b px-7 py-3.5 backdrop-blur">
        {pill(live)}
        <span className="flex-1" />
        {live ? <Link to="/posts/$slug" params={{ slug: post.slug }} search={{}} className="border-line-3 inline-flex h-9 items-center rounded-lg border px-3.5 text-[13px]">{t("drafts.viewOnSite")}</Link> : null}
        <Link to="/escrever/$id" params={{ id: post.id }} data-press className="bg-cta inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">
          {live ? t("drafts.edit") : t("drafts.continueWriting")} <span aria-hidden="true">→</span>
        </Link>
      </div>
      {post.cover ? <img src={post.cover} alt="" className="border-line h-56 w-full flex-none border-b object-cover" /> : null}
      <div className="mx-auto w-full max-w-[780px] flex-1 px-7 py-9 @container">
        <h2 className="font-display m-0 mb-3 text-[30px] leading-tight font-extrabold text-balance">{post.subject}</h2>
        <dl className="text-dim m-0 mb-5 flex flex-wrap gap-x-7 gap-y-2 text-[13px]">
          {facts.map(([term, value]) => (
            <div key={term} className="flex min-w-0 gap-2"><dt className="text-faint">{term}</dt><dd className="m-0 truncate">{value}</dd></div>
          ))}
        </dl>
        {post.labels.length > 0 ? (
          <ul className="m-0 mb-7 flex list-none flex-wrap gap-2 p-0">
            {post.labels.map((label) => <li key={label} className="border-line text-dim rounded-full border px-2.5 py-0.5 text-xs">#{label}</li>)}
          </ul>
        ) : null}
        <Suspense fallback={<div aria-label={t("drafts.loadingText")} className="flex flex-col gap-3"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-11/12" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></div>}>
          <PreviewText id={post.id} />
        </Suspense>
      </div>
    </article>
  );
}

function PreviewText({ id }: { id: string }) {
  const t = useT();
  const { data } = useAdminPost(id);
  return data.body.trim() ? <MarkdownBody>{data.body}</MarkdownBody> : <p className="text-faint m-0 italic">{t("drafts.noText")}</p>;
}
