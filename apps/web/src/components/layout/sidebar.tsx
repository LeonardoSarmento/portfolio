import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { useT } from "@/i18n/react";
import { BotAvatar } from "@/components/ui/bot-avatar";
import { NavTip } from "@/components/layout/nav-tip";
import { UserMenu } from "@/components/layout/user-menu";
import { ContinueReading, Temas, VISTAS } from "@/components/layout/library-nav";
import { ICON, PathIcon } from "@/components/ui/path-icon";
import { authClient } from "@/lib/auth-client";
import { useTriage } from "@/lib/list-state";
import { parseVista } from "@/lib/library";
import { listPostsOptions } from "@/lib/posts";
import { projectsQueryOptions } from "@/lib/projects";
import { useReadSlugs } from "@/lib/read-state";
import { openSearch } from "@/lib/search-panel";
import { toggleSidebar, useSidebarCollapsed } from "@/lib/sidebar";
import { useAuthorAccess } from "@/lib/author";
import { useTRPC } from "@/utils/trpc";

type Folder = { id: string; label: string; icon: string; to: string; count?: number };

// The sidebar of the design (component "Sidebar"): 272 px open, 64 px collapsed (B), folders with
// counts, the author's extra section, labels with a colour dot, and the account at the foot. The
// counts all come from the real posts, projects and drafts.
export function AppSidebar() {
  const collapsed = useSidebarCollapsed();
  const t = useT();
  // The head script (SIDEBAR_HEAD_SCRIPT) sized the rail before React loaded; now the component owns the width.
  useEffect(() => {
    const frame = requestAnimationFrame(() => delete document.documentElement.dataset.sidebar);
    return () => cancelAnimationFrame(frame);
  }, []);
  const trpc = useTRPC();
  const { data: session } = authClient.useSession();
  const { author: isAuthor } = useAuthorAccess();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const vista = useRouterState({ select: (s) => parseVista((s.location.search as { vista?: unknown }).vista) });
  const read = useReadSlugs();
  const triage = useTriage();
  const posts = useQuery(listPostsOptions(trpc));
  const projects = useQuery(projectsQueryOptions);
  // The author's drafts: an exact count from the database (not the capped list), only for the author.
  const drafts = useQuery({ ...trpc.post.draftCount.queryOptions(), enabled: isAuthor });

  const items = posts.data?.items ?? [];
  const labels = [...items.flatMap((p) => p.labels).reduce((m, l) => m.set(l, (m.get(l) ?? 0) + 1), new Map<string, number>())];
  const unreadCount = items.filter((p) => !read.has(p.slug) && !triage.isArchived(p.slug)).length;
  const vistaCount = { "nao-lidas": unreadCount, favoritos: triage.starredCount, "ler-depois": undefined, arquivadas: items.filter((p) => triage.isArchived(p.slug)).length } as const;

  const folders: Array<Folder> = [
    { id: "posts", label: t("nav.posts"), icon: ICON.posts, to: "/posts", count: items.length },
    { id: "projetos", label: t("nav.projects"), icon: ICON.projects, to: "/projetos", count: projects.data?.length },
    { id: "sobre", label: t("nav.about"), icon: ICON.about, to: "/" },
    { id: "contato", label: t("nav.contact"), icon: ICON.contact, to: "/contato" },
    { id: "arquivo", label: t("nav.archive"), icon: ICON.archive, to: "/arquivo" },
  ];

  // One folder is current, as in the design: Posts covers the list, a label filter and a post;
  // the archive is its own page (/arquivo). The router's own "active" cannot say this for the
  // inbox views (Posts and the vistas share the inbox route).
  const current =
    pathname.startsWith("/posts") && vista ? vista
    : pathname.startsWith("/posts") ? "posts"
    : pathname.startsWith("/projetos") ? "projetos"
    : pathname === "/" || pathname.startsWith("/sobre") ? "sobre"
    : pathname.startsWith("/arquivo") ? "arquivo"
    : pathname.startsWith("/contato") ? "contato"
    : pathname.startsWith("/rascunhos") || pathname.startsWith("/escrever") ? "rascunhos"
    : pathname.startsWith("/mensagens") ? "mensagens"
    : pathname.startsWith("/dashboard") ? "painel"
    : pathname.startsWith("/analytics") ? "analytics"
    : pathname.startsWith("/configuracoes") ? "configuracoes"
    : undefined;

  const row = (id: string) =>
    `flex items-center gap-2.5 rounded-lg hover:[@media(hover:hover)]:bg-selected ${
      current === id ? "bg-line text-foreground" : "text-soft"
    } ${collapsed ? "mx-auto size-10 justify-center" : "h-9 px-2.5"}`;

  const folderLink = (f: Folder) => (
    <NavTip key={f.id} label={f.label} show={collapsed}>
      <Link to={f.to} search={f.to === "/posts" ? {} : undefined} aria-label={f.label} aria-current={current === f.id ? "page" : undefined} className={row(f.id)}>
        <PathIcon d={f.icon} className="shrink-0" />
        {collapsed ? null : (
          <>
            <span className="flex-1 text-sm">{f.label}</span>
            {f.count === undefined ? null : <span className="text-dim text-xs">{f.count}</span>}
          </>
        )}
      </Link>
    </NavTip>
  );

  // The author's own screens: where things stand first (panel, analysis), then the daily work (drafts, messages), then settings.
  const authorLinks = [
    { id: "painel", label: t("nav.panel"), to: "/dashboard", icon: ICON.info },
    { id: "analytics", label: t("nav.analytics"), to: "/analytics", icon: ICON.chart },
    { id: "rascunhos", label: t("nav.drafts"), to: "/rascunhos", icon: ICON.write },
    { id: "mensagens", label: t("nav.messages"), to: "/mensagens", icon: ICON.contact },
    { id: "configuracoes", label: t("nav.settings"), to: "/configuracoes", icon: ICON.settings },
  ] as const;

  const sectionLabel = "text-faint px-2.5 pt-2 pb-1 text-[11px] tracking-[0.06em] uppercase";

  return (
    <aside
      aria-label={t("nav.sidebar")}
      data-collapsed={collapsed}
      className={`bg-side border-line text-foreground font-ui hidden h-full flex-none flex-col overflow-x-hidden overflow-y-auto border-r md:flex ${collapsed ? "no-scrollbar w-16" : "w-68"}`}
    >
      {collapsed ? (
        <div className="flex flex-col items-center gap-2 pt-3.5 pb-2.5">
          <BotAvatar size={34} />
          <NavTip label={t("nav.expand")} hint="B">
            <button type="button" onClick={toggleSidebar} aria-label={t("nav.expandSidebar")} aria-expanded={false} className="hover:[@media(hover:hover)]:bg-selected text-soft flex size-9 items-center justify-center rounded-lg active:scale-[0.97]">
              <PathIcon d={ICON.sidebar} />
            </button>
          </NavTip>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 py-3.5 pr-3 pl-3.5">
          <BotAvatar size={34} />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="font-display truncate text-[15px] font-extrabold">Leonardo Sarmento</div>
            <div className="text-dim text-xs">{t("brand.tagline")}</div>
          </div>
          <button type="button" onClick={toggleSidebar} aria-label={t("nav.collapseSidebar")} aria-expanded title={t("nav.collapseHint")} className="hover:[@media(hover:hover)]:bg-selected text-soft flex size-9 items-center justify-center rounded-lg active:scale-[0.97]">
            <PathIcon d={ICON.sidebar} />
          </button>
        </div>
      )}

      <div className="flex justify-center px-3 pt-1 pb-2">
        {collapsed ? (
          <NavTip label={t("nav.searchShort")} hint="Ctrl K">
            <button type="button" onClick={openSearch} aria-label={t("nav.searchWithKey")} className="bg-field-2 border-line-2 text-soft flex size-10 items-center justify-center rounded-[10px] border active:scale-[0.97]">
              <PathIcon d={ICON.search} strokeWidth={2} />
            </button>
          </NavTip>
        ) : (
          <button type="button" onClick={openSearch} aria-label={t("nav.search")} className="bg-field-2 border-line-2 text-dim flex h-[38px] flex-1 items-center gap-2 rounded-[10px] border px-2.5 text-left active:scale-[0.97]">
            <PathIcon d={ICON.search} size={16} strokeWidth={2} />
            <span className="flex-1 text-[13px]">{t("nav.search")}</span>
            <kbd className="border-line-3 text-soft rounded-sm border px-1.5 py-px font-ui text-[11px]">Ctrl K</kbd>
          </button>
        )}
      </div>

      {isAuthor ? (
        <div className="flex justify-center px-3 pt-0.5 pb-3">
          {collapsed ? (
            <NavTip label={t("nav.write")} hint="N">
              <Link to="/escrever" aria-label={t("nav.writeWithKey")} className="bg-cta flex size-10 items-center justify-center rounded-[10px] text-white active:scale-[0.97]">
                <PathIcon d={ICON.write} strokeWidth={1.9} />
              </Link>
            </NavTip>
          ) : (
            <Link to="/escrever" className="bg-cta flex h-10 flex-1 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-white active:scale-[0.97]">
              <PathIcon d={ICON.write} strokeWidth={1.9} />
              <span className="flex-1">{t("nav.write")}</span>
              <kbd className="rounded-sm border border-white/40 px-1.5 py-px font-ui text-[11px]">N</kbd>
            </Link>
          )}
        </div>
      ) : null}

      <nav aria-label={t("nav.folders")} className="flex flex-col gap-0.5 px-2">
        {collapsed ? null : <div className={sectionLabel}>{t("nav.folders")}</div>}
        {folders.map(folderLink)}
      </nav>

      {isAuthor ? (
        <nav aria-label={t("nav.authorArea")} className="flex flex-col gap-0.5 px-2 pt-2.5">
          {collapsed ? null : <div className={sectionLabel}>{t("nav.authorArea")}</div>}
          {authorLinks.map((link) => (
            <NavTip key={link.id} label={link.label} show={collapsed}>
              <Link to={link.to} aria-label={link.label} aria-current={current === link.id ? "page" : undefined} className={row(link.id)}>
                <PathIcon d={link.icon} className="shrink-0" />
                {collapsed ? null : (
                  <>
                    <span className="flex-1 text-sm">{link.label}</span>
                    {link.id === "rascunhos" && drafts.data !== undefined ? <span className="text-dim text-xs">{drafts.data}</span> : null}
                  </>
                )}
              </Link>
            </NavTip>
          ))}
        </nav>
      ) : null}

      <nav aria-label={t("nav.views")} className="flex flex-col gap-0.5 px-2 pt-2.5">
        {collapsed ? null : <div className={sectionLabel}>{t("nav.views")}</div>}
        {VISTAS.map((v) => (
          <NavTip key={v.id} label={t(v.label)} show={collapsed}>
            <Link to="/posts" search={{ vista: v.id }} aria-label={t(v.label)} aria-current={current === v.id ? "page" : undefined} className={row(v.id)}>
              <PathIcon d={v.d} className="shrink-0" />
              {collapsed ? null : (
                <>
                  <span className="flex-1 text-sm">{t(v.label)}</span>
                  {vistaCount[v.id] === undefined ? null : <span className="text-dim text-xs">{vistaCount[v.id]}</span>}
                </>
              )}
            </Link>
          </NavTip>
        ))}
      </nav>

      {collapsed ? null : (
        <>
          <Temas labels={labels.map(([name]) => name)} className="px-[18px] pt-2.5" />
          <ContinueReading className="mx-3 mt-3.5" />
        </>
      )}

      <div className="flex-1" />

      {collapsed ? null : <LanguageSwitcher className="justify-center px-3 pb-2" />}

      <div className="border-line bg-side sticky bottom-0 z-10 flex items-center justify-center gap-2.5 border-t px-3 py-2.5">
        {session ? (
          <UserMenu name={session.user.name} email={session.user.email} collapsed={collapsed} author={isAuthor} />
        ) : collapsed ? (
          <NavTip label={t("nav.signIn")}>
            <Link to="/login" aria-label={t("nav.signIn")} className="border-line-3 flex size-10 items-center justify-center rounded-[10px] border active:scale-[0.97]">
              <PathIcon d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3" strokeWidth={1.9} />
            </Link>
          </NavTip>
        ) : (
          <>
            <div className="text-dim flex-1 text-xs leading-snug">{t("nav.signInHint")}</div>
            <Link to="/login" className="border-line-3 flex h-9 items-center rounded-[10px] border px-4 text-[13px] font-semibold">
              {t("nav.signIn")}
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}
