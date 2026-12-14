import { POSTS_SEARCH } from "@portfolio/api/schemas/post-limits";
import { useDates, useI18n } from "@/i18n/react";
import type { TextKey } from "@/i18n/translate";
import { joinLocale } from "@/i18n/url";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, useState } from "react";

import { PathIcon, ICON } from "@/components/ui/path-icon";
import { NoResultsState } from "@/components/ui/states";
import { LABEL_COLORS, mockCoverText } from "@/lib/mock";
import { listPostsOptions, previewOf } from "@/lib/posts";
import { projectsQueryOptions } from "@/lib/projects";
import { closeSearch, openSearch, useSearchOpen } from "@/lib/search-panel";
import { useAuthorAccess } from "@/lib/author";
import { openContact } from "@/lib/contact-sheet";
import { useTRPC } from "@/utils/trpc";

type Tab = "all" | "posts" | "projects" | "labels" | "actions";
type Entry =
  | { type: "post"; key: string; slug: string; subject: string; excerpt: string; labels: Array<string>; day: string }
  | { type: "project"; key: string; slug: string; title: string; summary: string }
  | { type: "label"; key: string; name: string; count: number; color: string }
  | { type: "action"; key: string; title: string; hint: string };

const TABS: Array<[Tab, TextKey]> = [["all", "search.all"], ["posts", "search.posts"], ["projects", "search.projects"], ["labels", "search.labels"], ["actions", "search.actions"]];
/** How many of the newest posts the panel lists before anything is typed. */
const BROWSE_POSTS = 8;
const GROUP: Record<Entry["type"], TextKey> = { post: "search.posts", project: "search.projects", label: "search.labels", action: "search.actions" };

/** The term wrapped in <mark>, matched case-insensitively and literally (no regex from user text). */
function Highlight({ text, term }: { text: string; term: string }) {
  if (term.length === 0) {return text;}
  const lower = text.toLowerCase();
  const needle = term.toLowerCase();
  const parts: Array<{ text: string; hit: boolean }> = [];
  let from = 0;
  for (let at = lower.indexOf(needle); at !== -1; at = lower.indexOf(needle, from)) {
    if (at > from) {parts.push({ text: text.slice(from, at), hit: false });}
    parts.push({ text: text.slice(at, at + needle.length), hit: true });
    from = at + needle.length;
  }
  if (from < text.length) {parts.push({ text: text.slice(from), hit: false });}
  return parts.map((part, i) =>
    part.hit ? <mark key={i} className="bg-signal/20 text-signal-softer rounded-[3px] px-0.5">{part.text}</mark> : <Fragment key={i}>{part.text}</Fragment>,
  );
}

const kbd = "border-line-3 bg-selected text-soft rounded-[5px] border border-b-2 px-1.5 text-[11px] leading-snug font-semibold font-ui";
const chip = "border-line-3 text-soft rounded-full border px-2 text-[11px] leading-[18px] whitespace-nowrap";

// Global search (design 02): Ctrl K opens a 920 px panel with tabs, grouped results and a preview.
// Posts come from the server (post.search); projects and labels are filtered from what the site
// already loaded. A native <dialog> gives the focus trap and the backdrop; it opens and closes
// without animation on purpose (keyboard driven, used all day).
export function SearchPanel() {
  const { t, locale } = useI18n();
  const { shortDay } = useDates();
  const isOpen = useSearchOpen();
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const trpc = useTRPC();
  const { author: isAuthor } = useAuthorAccess();

  useHotkey("Mod+K", () => (isOpen ? closeSearch() : openSearch()), { preventDefault: true, meta: { name: t("shortcuts.globalSearch") } });

  useEffect(() => {
    const el = dialog.current;
    if (!el) {return;}
    if (isOpen && !el.open) {el.showModal();}
    if (!isOpen && el.open) {el.close();}
  }, [isOpen]);

  // Wait for a pause in typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 200);
    return () => clearTimeout(timer);
  }, [text]);

  const ready = term.length >= POSTS_SEARCH.minTerm;
  // No retries: someone is typing and wants the answer (or the failure) now, not after 7 seconds.
  const search = useQuery({ ...trpc.post.search.queryOptions({ term }), enabled: isOpen && ready, retry: false });
  const posts = useQuery({ ...listPostsOptions(trpc), enabled: isOpen });
  const projects = useQuery({ ...projectsQueryOptions, enabled: isOpen });

  const needle = term.toLowerCase();
  // Nothing typed yet (or too short to search): browse everything instead of an empty panel. The
  // newest posts, every project and every label; typing narrows them down.
  const browsing = !ready;
  const entries: Array<Entry> = [
        ...(browsing ? (posts.data?.items ?? []).slice(0, BROWSE_POSTS) : (search.data ?? [])).map((p): Entry => ({ type: "post", key: `p-${p.slug}`, slug: p.slug, subject: p.subject, excerpt: previewOf(p.excerpt), labels: p.labels, day: shortDay(p.publishedAt?.slice(0, 10) ?? "") })),
        ...(projects.data ?? []).filter((p) => browsing || `${p.title} ${p.summary} ${p.stack.join(" ")}`.toLowerCase().includes(needle)).map((p): Entry => ({ type: "project", key: `j-${p.slug}`, slug: p.slug, title: p.title, summary: p.summary })),
        ...[...(posts.data?.items ?? []).flatMap((p) => p.labels).reduce((m, l) => m.set(l, (m.get(l) ?? 0) + 1), new Map<string, number>())]
          .filter(([name]) => browsing || name.toLowerCase().includes(needle))
          .map(([name, count], i): Entry => ({ type: "label", key: `l-${name}`, name, count, color: LABEL_COLORS[i % LABEL_COLORS.length] })),
        ...(isAuthor
          ? [{ type: "action", key: "a-write", title: browsing ? t("search.writeNew") : t("search.writeAbout", term), hint: browsing ? t("search.writeNewHint") : t("search.writeAboutHint") } as Entry]
          : []),
  ];
  const counts: Record<Tab, number> = {
    all: entries.length,
    posts: entries.filter((e) => e.type === "post").length,
    projects: entries.filter((e) => e.type === "project").length,
    labels: entries.filter((e) => e.type === "label").length,
    actions: entries.filter((e) => e.type === "action").length,
  };
  // A tab that has no results any more (the term changed) falls back to "Tudo" instead of staying empty.
  const activeTab: Tab = tab !== "all" && counts[tab] === 0 ? "all" : tab;
  const shown = activeTab === "all" ? entries : entries.filter((e) => `${e.type}s` === activeTab || (activeTab === "actions" && e.type === "action"));
  const current = shown[Math.min(active, Math.max(shown.length - 1, 0))];

  useEffect(() => setActive(0), [term, tab]);
  // The fallback becomes the real tab, so the old one does not silently come back with a later term.
  useEffect(() => {
    if (tab !== activeTab) {setTab(activeTab);}
  }, [tab, activeTab]);
  useEffect(() => {
    if (current) {document.getElementById(`search-hit-${current.key}`)?.scrollIntoView({ block: "nearest" });}
  }, [current?.key]);

  const open = (entry: Entry, newTab = false) => {
    if (newTab && entry.type !== "action") {
      const path = entry.type === "post" ? `/posts/${entry.slug}` : entry.type === "project" ? `/projetos/${entry.slug}` : `/?label=${encodeURIComponent(entry.name)}`;
      window.open(joinLocale(path, locale), "_blank", "noopener");
      return;
    }
    closeSearch();
    if (entry.type === "post") {void navigate({ to: "/posts/$slug", params: { slug: entry.slug }, search: {} });}
    else if (entry.type === "project") {void navigate({ to: "/projetos/$slug", params: { slug: entry.slug }, search: {} });}
    else if (entry.type === "label") {void navigate({ to: "/posts", search: { labels: entry.name } });}
    else {void navigate({ to: "/escrever", search: term.length >= POSTS_SEARCH.minTerm ? { assunto: term } : {} });}
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (shown.length === 0) {return;}
      setActive((i) => (event.key === "ArrowDown" ? Math.min(i + 1, shown.length - 1) : Math.max(i - 1, 0)));
    } else if (event.key === "Enter" && current) {
      open(current, event.ctrlKey || event.metaKey);
    } else if (event.key === "Tab") {
      event.preventDefault();
      const enabled = TABS.filter(([id]) => id === "all" || counts[id] > 0).map(([id]) => id);
      const at = enabled.indexOf(activeTab);
      setTab(enabled[(at + (event.shiftKey ? -1 : 1) + enabled.length) % enabled.length] ?? "all");
    }
  };

  const groups = (["post", "project", "label", "action"] as const)
    .map((type) => [type, shown.filter((e) => e.type === type)] as const)
    .filter(([, list]) => list.length > 0);
  const preview = current?.type === "post" ? current : undefined;

  return (
    <dialog
      ref={dialog}
      aria-label={t("search.label")}
      onClose={closeSearch}
      onClick={(event) => {
        if (event.target === dialog.current) {closeSearch();}
      }}
      className="search-panel font-ui text-foreground m-0 mx-auto mt-[72px] w-[min(920px,calc(100vw-1.5rem))] overflow-hidden rounded-[18px] border border-line-2 bg-field-2 p-0 shadow-[0_0_0_1px_rgba(255,255,255,0.03),0_40px_90px_rgba(0,0,0,0.7)] backdrop:bg-[rgba(5,5,5,0.7)] backdrop:backdrop-blur-[3px]"
    >
      <div className="flex h-[66px] items-center gap-3.5 px-5">
        <PathIcon d={ICON.search} size={22} strokeWidth={2} className="text-signal-soft flex-none" />
        <input
          autoFocus
          role="combobox"
          aria-label={t("search.placeholder")}
          aria-expanded={shown.length > 0}
          aria-autocomplete="list"
          aria-controls={shown.length > 0 ? "search-results" : undefined}
          aria-activedescendant={current ? `search-hit-${current.key}` : undefined}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          maxLength={POSTS_SEARCH.maxTerm}
          placeholder={t("search.placeholder")}
          className="font-display placeholder:text-faint min-w-0 flex-1 border-0 bg-transparent text-xl font-bold text-foreground outline-none"
        />
        {text ? (
          <button type="button" aria-label={t("search.clear")} onClick={() => setText("")} className="bg-line text-soft flex size-7 flex-none items-center justify-center rounded-full">
            <PathIcon d={ICON.close} size={14} strokeWidth={2.4} />
          </button>
        ) : null}
        <kbd className={`${kbd} hidden md:inline`}>Esc</kbd>
      </div>

      <div className="flex items-end border-y border-line bg-side px-[22px]">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={activeTab === id}
            disabled={id !== "all" && counts[id] === 0}
            onClick={() => setTab(id)}
            className={`mr-[18px] flex h-10 items-center gap-1.5 border-0 border-b-2 bg-transparent px-1 text-[13px] ${activeTab === id ? "border-b-signal text-foreground" : "text-dim border-b-transparent"} disabled:text-faint disabled:cursor-default`}
          >
            {t(label)}
            <span className={`rounded-full px-[7px] text-[11px] leading-[18px] ${activeTab === id ? "bg-callout-line text-signal-softer" : "bg-line text-dim"}`}>{counts[id]}</span>
          </button>
        ))}
        <span className="flex-1" />
        <span className="text-faint hidden h-10 items-center gap-1.5 text-xs md:flex"><kbd className={kbd}>Tab</kbd> {t("search.switchTab")}</span>
      </div>

      <div className="flex min-h-[440px]">
        <div className="w-full flex-none border-r border-line bg-field-2 pb-2.5 md:w-[500px]">
          <div aria-live="polite" id="search-results" role={shown.length > 0 ? "listbox" : undefined} aria-label={t("search.results")} className="max-h-[440px] overflow-y-auto">
            {browsing && entries.length === 0 && (posts.isPending || projects.isPending) ? (
              <p className="text-dim px-[22px] py-6 text-sm">{t("search.loading")}</p>
            ) : !browsing && search.isError ? (
              <p role="alert" className="px-[22px] py-6 text-sm">{t("search.failed")}</p>
            ) : !browsing && search.isPending ? (
              <p className="text-dim px-[22px] py-6 text-sm">{t("search.searching")}</p>
            ) : shown.length === 0 ? (
              <NoResultsState
                term={term}
                suggestions={(posts.data?.items ?? []).flatMap((p) => p.labels).filter((l, i, all) => all.indexOf(l) === i).slice(0, 3).map((l) => (
                  <button key={l} type="button" onClick={() => setText(l)} className="border-line-2 text-soft rounded-full border px-2.5 py-0.5 text-xs">{l}</button>
                ))}
                action={<button type="button" onClick={() => { closeSearch(); openContact({ subject: t("search.suggestSubject", term) }); }} className="border-line-3 text-foreground inline-flex h-9 items-center rounded-lg border px-4 text-[13px] font-semibold">{t("search.suggestTopic")}</button>}
              />
            ) : (
              groups.map(([type, list]) => (
                <div key={type} role="group" aria-label={t(GROUP[type])}>
                  <div className="text-faint flex items-center px-[22px] pt-3.5 pb-1.5 text-[11px] tracking-[0.07em] uppercase"><span>{t(GROUP[type])}</span><span className="flex-1" /><span className="tracking-normal">{list.length}</span></div>
                  {list.map((entry) => {
                    const on = entry.key === current?.key;
                    return (
                      <div
                        key={entry.key}
                        id={`search-hit-${entry.key}`}
                        role="option"
                        aria-selected={on}
                        data-active={on}
                        onMouseMove={() => setActive(shown.indexOf(entry))}
                        onClick={() => open(entry)}
                        className={`mx-2.5 my-0.5 flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 ${on ? "bg-selected shadow-[inset_0_0_0_1px_var(--callout-line)]" : ""} ${entry.type === "label" || entry.type === "action" ? "items-center" : ""}`}
                      >
                        <div className={`flex size-[34px] flex-none items-center justify-center rounded-[9px] border ${on && entry.type === "post" ? "border-callout-line bg-callout text-signal-soft" : "border-line-2 bg-selected text-soft"}`}>
                          <PathIcon d={entry.type === "post" ? ICON.posts : entry.type === "project" ? ICON.projects : entry.type === "label" ? ICON.tag : ICON.write} size={entry.type === "post" ? 18 : 17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          {entry.type === "post" ? (
                            <>
                              <div className="leading-snug font-semibold"><Highlight text={entry.subject} term={term} /></div>
                              <div className="text-dim mt-[3px] line-clamp-2 text-xs leading-normal">…<Highlight text={entry.excerpt} term={term} />…</div>
                              <div className="mt-[7px] flex items-center gap-1.5">
                                {entry.labels.slice(0, 3).map((l) => <span key={l} className={chip}><Highlight text={l} term={term} /></span>)}
                                <span className="text-faint ml-0.5 text-[11px]">{entry.day}</span>
                              </div>
                            </>
                          ) : entry.type === "project" ? (
                            <>
                              <div className="leading-snug font-semibold"><Highlight text={entry.title} term={term} /></div>
                              <div className="text-dim mt-[3px] line-clamp-2 text-xs leading-normal"><Highlight text={entry.summary} term={term} /></div>
                            </>
                          ) : entry.type === "label" ? (
                            <div className="flex items-center gap-2"><span className="size-[9px] rounded-full" style={{ background: entry.color }} /><span className="font-semibold"><Highlight text={entry.name} term={term} /></span></div>
                          ) : (
                            <>
                              <div className="font-semibold">{entry.title}</div>
                              <div className="text-faint mt-px text-xs">{entry.hint}</div>
                            </>
                          )}
                        </div>
                        {entry.type === "label" ? <span className="text-faint text-xs">{t("search.posts_count", entry.count)}</span> : null}
                        {on ? <kbd className={`${kbd} mt-0.5 hidden md:inline`}>{entry.type === "action" ? "N" : "↵"}</kbd> : null}
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-side hidden min-w-0 flex-1 flex-col md:flex">
          {preview ? (
            <>
              <div className="px-6 pt-5">
                <div className="relative h-[104px] overflow-hidden rounded-xl border border-[#1f3a28] bg-[linear-gradient(135deg,#14532d_0%,#0a2e18_50%,#0f0f0f_100%)]">
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.05)_1px,transparent_1px)] bg-[length:24px_24px]" />
                  <div className="font-display absolute bottom-3 left-4 text-[22px] font-extrabold text-white/90">{mockCoverText(preview.subject)}</div>
                </div>
              </div>
              <div className="flex-1 px-6 pt-4">
                <div className="mb-2.5 flex gap-1.5">{preview.labels.slice(0, 3).map((l) => <span key={l} className={chip}>{l}</span>)}</div>
                <div className="font-display mb-1.5 text-[19px] leading-tight font-extrabold">{preview.subject}</div>
                <div className="text-dim mb-3.5 flex items-center gap-2.5 text-xs">
                  <span className="bg-line font-display flex size-[22px] items-center justify-center rounded-full text-[10px] font-extrabold text-foreground">LS</span>
                  Leonardo Sarmento · {preview.day}
                </div>
                <div className="font-serif text-[13.5px] leading-[1.75] text-soft line-clamp-6">{preview.excerpt}</div>
              </div>
              <div className="flex items-center gap-2.5 border-t border-line px-6 py-3.5">
                <span className="text-faint flex-1 text-xs">{browsing ? t("search.recentPost") : t("search.newestWithTerm")}</span>
                <button type="button" onClick={() => open(preview)} className="bg-cta inline-flex h-9 items-center gap-2 rounded-[9px] px-3.5 text-[13px] font-semibold text-white active:scale-[0.97]">
                  {t("search.openPost")} <kbd className="rounded-[5px] border border-white/35 bg-black/25 px-1.5 text-[11px] text-white">↵</kbd>
                </button>
              </div>
            </>
          ) : (
            <p className="text-faint m-auto px-6 text-center text-sm">{t("search.preview")}</p>
          )}
        </div>
      </div>

      <footer className="text-faint hidden h-11 items-center gap-5 border-t border-line bg-side px-[22px] text-xs md:flex">
        <span className="flex items-center gap-1.5"><kbd className={kbd}>↑</kbd><kbd className={kbd}>↓</kbd> {t("search.navigate")}</span>
        <span className="flex items-center gap-1.5"><kbd className={kbd}>↵</kbd> {t("search.open")}</span>
        <span className="flex items-center gap-1.5"><kbd className={kbd}>Ctrl</kbd><kbd className={kbd}>↵</kbd> {t("search.newTab")}</span>
        <span className="flex-1" />
        <span>{t("search.scope")}</span>
      </footer>
    </dialog>
  );
}
