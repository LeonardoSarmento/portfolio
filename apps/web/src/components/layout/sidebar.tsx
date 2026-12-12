import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { BotAvatar } from "@/components/ui/bot-avatar";
import { NavTip } from "@/components/layout/nav-tip";
import { ContinueReading, Temas, VISTAS } from "@/components/layout/library-nav";
import { ICON, PathIcon } from "@/components/ui/path-icon";
import { authClient } from "@/lib/auth-client";
import { useTriage } from "@/lib/list-state";
import { parseVista } from "@/lib/library";
import { MOCK_ACCOUNT, MOCK_COUNTS } from "@/lib/mock";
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
// counts come from the real posts and projects; the archive and drafts counts are simulated.
export function AppSidebar() {
  const collapsed = useSidebarCollapsed();
  // The head script (SIDEBAR_HEAD_SCRIPT) sized the rail before React loaded; now the component owns the width.
  useEffect(() => {
    const frame = requestAnimationFrame(() => delete document.documentElement.dataset.sidebar);
    return () => cancelAnimationFrame(frame);
  }, []);
  const trpc = useTRPC();
  const { data: session } = authClient.useSession();
  const { author: isAuthor } = useAuthorAccess();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const vista = useRouterState({ select: (s) => parseVista((s.location.search as { vista?: unknown }).vista) });
  const read = useReadSlugs();
  const triage = useTriage();
  const posts = useQuery(listPostsOptions(trpc));
  const projects = useQuery(projectsQueryOptions);

  const items = posts.data?.items ?? [];
  const labels = [...items.flatMap((p) => p.labels).reduce((m, l) => m.set(l, (m.get(l) ?? 0) + 1), new Map<string, number>())];
  const unreadCount = items.filter((p) => !read.has(p.slug) && !triage.isArchived(p.slug)).length;
  const vistaCount = { "nao-lidas": unreadCount, favoritos: triage.starredCount, "ler-depois": undefined } as const;

  const folders: Array<Folder> = [
    { id: "posts", label: "Posts", icon: ICON.posts, to: "/posts", count: items.length },
    { id: "projetos", label: "Projetos", icon: ICON.projects, to: "/projetos", count: projects.data?.length },
    { id: "sobre", label: "Sobre", icon: ICON.about, to: "/" },
    { id: "contato", label: "Contato", icon: ICON.contact, to: "/contato" },
    { id: "arquivo", label: "Arquivo", icon: ICON.archive, to: "/posts", count: MOCK_COUNTS.archive },
  ];

  // One folder is current, as in the design: Posts covers the list, a label filter and a post;
  // the archive is only simulated, so it never is. The router's own "active" cannot say this
  // (Posts and Arquivo share the inbox route).
  const current =
    pathname.startsWith("/posts") && vista ? vista
    : pathname.startsWith("/posts") ? "posts"
    : pathname.startsWith("/projetos") ? "projetos"
    : pathname === "/" || pathname.startsWith("/sobre") ? "sobre"
    : pathname.startsWith("/contato") ? "contato"
    : pathname.startsWith("/rascunhos") || pathname.startsWith("/escrever") ? "rascunhos"
    : pathname.startsWith("/mensagens") ? "mensagens"
    : pathname.startsWith("/dashboard") ? "painel"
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

  const sectionLabel = "text-faint px-2.5 pt-2 pb-1 text-[11px] tracking-[0.06em] uppercase";

  return (
    <aside
      aria-label="Barra lateral"
      data-collapsed={collapsed}
      className={`bg-side border-line text-foreground font-ui hidden h-full flex-none flex-col overflow-x-hidden overflow-y-auto border-r md:flex ${collapsed ? "no-scrollbar w-16" : "w-68"}`}
    >
      {collapsed ? (
        <div className="flex flex-col items-center gap-2 pt-3.5 pb-2.5">
          <BotAvatar size={34} still />
          <NavTip label="Expandir" hint="B">
            <button type="button" onClick={toggleSidebar} aria-label="Expandir barra lateral" aria-expanded={false} className="hover:[@media(hover:hover)]:bg-selected text-soft flex size-9 items-center justify-center rounded-lg active:scale-[0.97]">
              <PathIcon d={ICON.sidebar} />
            </button>
          </NavTip>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 py-3.5 pr-3 pl-3.5">
          <BotAvatar size={34} still />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="font-display truncate text-[15px] font-extrabold">Leonardo Sarmento</div>
            <div className="text-dim text-xs">Portfólio · inbox</div>
          </div>
          <button type="button" onClick={toggleSidebar} aria-label="Recolher barra lateral" aria-expanded title="Recolher (B)" className="hover:[@media(hover:hover)]:bg-selected text-soft flex size-9 items-center justify-center rounded-lg active:scale-[0.97]">
            <PathIcon d={ICON.sidebar} />
          </button>
        </div>
      )}

      <div className="flex justify-center px-3 pt-1 pb-2">
        {collapsed ? (
          <NavTip label="Buscar" hint="Ctrl K">
            <button type="button" onClick={openSearch} aria-label="Buscar em tudo (Ctrl K)" className="bg-field-2 border-line-2 text-soft flex size-10 items-center justify-center rounded-[10px] border active:scale-[0.97]">
              <PathIcon d={ICON.search} strokeWidth={2} />
            </button>
          </NavTip>
        ) : (
          <button type="button" onClick={openSearch} aria-label="Buscar em tudo" className="bg-field-2 border-line-2 text-dim flex h-[38px] flex-1 items-center gap-2 rounded-[10px] border px-2.5 text-left active:scale-[0.97]">
            <PathIcon d={ICON.search} size={16} strokeWidth={2} />
            <span className="flex-1 text-[13px]">Buscar em tudo</span>
            <kbd className="border-line-3 text-soft rounded-sm border px-1.5 py-px font-ui text-[11px]">Ctrl K</kbd>
          </button>
        )}
      </div>

      {isAuthor ? (
        <div className="flex justify-center px-3 pt-0.5 pb-3">
          {collapsed ? (
            <NavTip label="Escrever post" hint="N">
              <Link to="/escrever" aria-label="Escrever post (N)" className="bg-cta flex size-10 items-center justify-center rounded-[10px] text-white active:scale-[0.97]">
                <PathIcon d={ICON.write} strokeWidth={1.9} />
              </Link>
            </NavTip>
          ) : (
            <Link to="/escrever" className="bg-cta flex h-10 flex-1 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-white active:scale-[0.97]">
              <PathIcon d={ICON.write} strokeWidth={1.9} />
              <span className="flex-1">Escrever post</span>
              <kbd className="rounded-sm border border-white/40 px-1.5 py-px font-ui text-[11px]">N</kbd>
            </Link>
          )}
        </div>
      ) : null}

      <nav aria-label="Pastas" className="flex flex-col gap-0.5 px-2">
        {collapsed ? null : <div className={sectionLabel}>Pastas</div>}
        {folders.map(folderLink)}
      </nav>

      {isAuthor ? (
        <nav aria-label="Seus rascunhos" className="flex flex-col gap-0.5 px-2 pt-2.5">
          {collapsed ? null : (
            <div className={`${sectionLabel} flex items-center gap-1.5`}>
              Só você vê <span className="border-line-3 text-dim rounded-full border px-1.5 text-[10px] tracking-normal normal-case">login</span>
            </div>
          )}
          <NavTip label="Rascunhos" show={collapsed}>
            <Link to="/rascunhos" aria-label="Rascunhos" aria-current={current === "rascunhos" ? "page" : undefined} className={row("rascunhos")}>
              <PathIcon d={ICON.write} className="shrink-0" />
              {collapsed ? null : (
                <>
                  <span className="flex-1 text-sm">Rascunhos</span>
                  <span className="text-dim text-xs">{MOCK_COUNTS.drafts}</span>
                </>
              )}
            </Link>
          </NavTip>
          <NavTip label="Mensagens" show={collapsed}>
            <Link to="/mensagens" aria-label="Mensagens" aria-current={current === "mensagens" ? "page" : undefined} className={row("mensagens")}>
              <PathIcon d={ICON.contact} className="shrink-0" />
              {collapsed ? null : <span className="flex-1 text-sm">Mensagens</span>}
            </Link>
          </NavTip>
          <NavTip label="Configurações" show={collapsed}>
            <Link to="/configuracoes" aria-label="Configurações" aria-current={current === "configuracoes" ? "page" : undefined} className={row("configuracoes")}>
              <PathIcon d={ICON.settings} className="shrink-0" />
              {collapsed ? null : <span className="flex-1 text-sm">Configurações</span>}
            </Link>
          </NavTip>
          <NavTip label="Painel" show={collapsed}>
            <Link to="/dashboard" aria-label="Painel" aria-current={current === "painel" ? "page" : undefined} className={row("painel")}>
              <PathIcon d={ICON.info} className="shrink-0" />
              {collapsed ? null : <span className="flex-1 text-sm">Painel</span>}
            </Link>
          </NavTip>
        </nav>
      ) : null}

      <nav aria-label="Vistas" className="flex flex-col gap-0.5 px-2 pt-2.5">
        {collapsed ? null : <div className={sectionLabel}>Vistas</div>}
        {VISTAS.map((v) => (
          <NavTip key={v.id} label={v.label} show={collapsed}>
            <Link to="/posts" search={{ vista: v.id }} aria-label={v.label} aria-current={current === v.id ? "page" : undefined} className={row(v.id)}>
              <PathIcon d={v.d} className="shrink-0" />
              {collapsed ? null : (
                <>
                  <span className="flex-1 text-sm">{v.label}</span>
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

      <div className="border-line flex items-center justify-center gap-2.5 border-t px-3 py-2.5">
        {session ? (
          <>
            <div className="bg-line font-display flex size-[34px] flex-none items-center justify-center rounded-full text-[13px] font-extrabold">
              {MOCK_ACCOUNT.initials}
            </div>
            {collapsed ? null : (
              <>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="text-[13px] font-semibold">{session.user.name}</div>
                  <div className="text-dim truncate text-xs">{session.user.email}</div>
                </div>
                <button
                  type="button"
                  aria-label="Sair da conta"
                  onClick={() => authClient.signOut({ fetchOptions: { onSuccess: () => void navigate({ to: "/" }) } })}
                  className="hover:[@media(hover:hover)]:bg-selected text-dim flex size-8 items-center justify-center rounded-lg active:scale-[0.97]"
                >
                  <PathIcon d={ICON.chevrons} size={16} />
                </button>
              </>
            )}
          </>
        ) : collapsed ? (
          <NavTip label="Entrar">
            <Link to="/login" aria-label="Entrar" className="border-line-3 flex size-10 items-center justify-center rounded-[10px] border active:scale-[0.97]">
              <PathIcon d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3" strokeWidth={1.9} />
            </Link>
          </NavTip>
        ) : (
          <>
            <div className="text-dim flex-1 text-xs leading-snug">Autor? Entre para escrever e ver rascunhos.</div>
            <Link to="/login" className="border-line-3 flex h-9 items-center rounded-[10px] border px-4 text-[13px] font-semibold">
              Entrar
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}
