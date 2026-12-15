import { Drawer } from "@base-ui/react/drawer";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import { PreferencesInline } from "@/components/layout/site-preferences";
import { useT } from "@/i18n/react";
import type { TextKey } from "@/i18n/translate";
import { BotAvatar } from "@/components/ui/bot-avatar";
import { ContinueReading, Temas, VISTAS } from "@/components/layout/library-nav";
import { ICON, PathIcon } from "@/components/ui/path-icon";
import { authClient } from "@/lib/auth-client";
import { useAuthorAccess } from "@/lib/author";
import { closeDrawer, openDrawer, useDrawerOpen } from "@/lib/drawer";
import { useTriage } from "@/lib/list-state";
import { listPostsOptions } from "@/lib/posts";
import { projectsQueryOptions } from "@/lib/projects";
import { useReadSlugs } from "@/lib/read-state";
import { openSearch } from "@/lib/search-panel";
import { useTRPC } from "@/utils/trpc";

// The icons of the design (path data shared with the sidebar), not a second icon set.
type FolderIconProps = { size: number; "aria-hidden"?: "true" };
const PostsIcon = ({ size }: FolderIconProps) => <PathIcon d={ICON.posts} size={size} />;
const ProjectsIcon = ({ size }: FolderIconProps) => <PathIcon d={ICON.projects} size={size} />;
const AboutIcon = ({ size }: FolderIconProps) => <PathIcon d={ICON.about} size={size} />;
const ContactIcon = ({ size }: FolderIconProps) => <PathIcon d={ICON.contact} size={size} />;
const folders = [
  { to: "/posts", label: "nav.posts", icon: PostsIcon },
  { to: "/projetos", label: "nav.projects", icon: ProjectsIcon },
  { to: "/", label: "nav.about", icon: AboutIcon },
  { to: "/contato", label: "nav.contact", icon: ContactIcon },
] as const satisfies ReadonlyArray<{ to: string; label: TextKey; icon: unknown }>;

/** The header button that opens the drawer. Phones only: the desktop has the side navigation. */
export function MenuButton() {
  const t = useT();
  return (
    <button
      type="button"
      onClick={openDrawer}
      aria-label={t("nav.openMenu")}
      className="flex size-11 items-center justify-center rounded-xl active:scale-[0.97] md:hidden"
    >
      <PathIcon d={ICON.sidebar} size={22} />
    </button>
  );
}

// The drawer of prototype 16: a native <dialog> (focus trap, backdrop, Esc) pinned to the left.
// It enters with the drawer curve and leaves at once (an exit is faster than an entrance), and it
// closes on any navigation, so a tap on a link never leaves it covering the new page.
export function MobileDrawer() {
  const t = useT();
  const open = useDrawerOpen();
  const { data: session } = authClient.useSession();
  const { author: isAuthor } = useAuthorAccess();
  const trpc = useTRPC();
  const posts = useQuery({ ...listPostsOptions(trpc), enabled: open });
  const projects = useQuery({ ...projectsQueryOptions, enabled: open });
  const items = posts.data?.items ?? [];
  const labels = [...items.flatMap((p) => p.labels).reduce((m, l) => m.set(l, (m.get(l) ?? 0) + 1), new Map<string, number>())];
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const read = useReadSlugs();
  const triage = useTriage();
  const vistaCount = { "nao-lidas": items.filter((p) => !read.has(p.slug) && !triage.isArchived(p.slug)).length, favoritos: triage.starredCount, "ler-depois": undefined, arquivadas: items.filter((p) => triage.isArchived(p.slug)).length } as const;

  useEffect(() => closeDrawer(), [pathname]);

  // A modal drawer hidden by `md:hidden` would still hold the page: growing past the phone breakpoint with the drawer
  // open closes it.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 72rem)");
    const onChange = () => wide.matches && closeDrawer();
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  const row = "flex h-12 items-center gap-3 rounded-[10px] px-3 data-[status=active]:bg-muted active:scale-[0.99]";
  return (
    // Swipe left to close (the panel follows the finger, the scrim fades with it); swipe right from the left edge of the screen to open.
    <Drawer.Root open={open} onOpenChange={(next) => (next ? openDrawer() : closeDrawer())} swipeDirection="left">
      {/* iOS Safari keeps the first ~20 px for its back swipe and cancels pointer events that start on a pannable element,
          so the strip is wider than that and takes the horizontal pan itself (touch-none). */}
      <Drawer.SwipeArea className="fixed top-16 bottom-0 left-0 z-40 w-8 touch-none md:hidden" />
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-50 bg-black/65 opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-[260ms] ease-out data-swiping:duration-0 data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength)*260ms)] md:hidden" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-stretch justify-start md:hidden">
          <Drawer.Popup
            aria-label={t("nav.menu")}
            className="bg-background text-foreground h-full w-[min(316px,calc(100vw-3rem))] touch-auto overflow-y-auto border-r outline-none [transform:translateX(var(--drawer-swipe-movement-x))] transition-transform duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-swiping:duration-0 data-swiping:select-none data-starting-style:[transform:translateX(-100%)] data-ending-style:[transform:translateX(-100%)] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*320ms)] motion-reduce:duration-200"
          >
            <Drawer.Content className="flex h-full flex-col">
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2.5 py-4 pr-3 pl-4">
          <BotAvatar size={36} />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="font-heading truncate text-base font-extrabold">Leonardo Sarmento</div>
            <div className="text-muted-foreground text-xs">{t("brand.tagline")}</div>
          </div>
          <button type="button" onClick={closeDrawer} aria-label={t("nav.closeMenu")} className="flex size-11 items-center justify-center rounded-[10px]">
            <XIcon size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="px-4 pb-3">
          <button
            type="button"
            onClick={() => {
              closeDrawer();
              openSearch();
            }}
            className="bg-card text-muted-foreground flex h-11 w-full items-center gap-2.5 rounded-xl border px-3 text-sm active:scale-[0.99]"
          >
            <MagnifyingGlassIcon size={18} aria-hidden="true" />
            {t("nav.search")}
          </button>
        </div>
        {/* The lists scroll; the header, the search and the account at the foot stay in place. */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <nav aria-label={t("nav.folders")} className="flex flex-col gap-0.5 px-2.5">
          <div className="text-muted-foreground px-2 pt-2 pb-1.5 text-[11px] tracking-wider uppercase">{t("nav.folders")}</div>
          {folders.map(({ to, label, icon: Icon }) => {
            const count = label === "nav.posts" ? items.length : label === "nav.projects" ? projects.data?.length : undefined;
            return (
              // Same-path taps (Sobre on /sobre) do not change the pathname, so the link closes it too.
              <Link key={to} to={to} className={row} activeOptions={{ exact: to === "/" }} onClick={closeDrawer}>
                <Icon size={20} aria-hidden="true" />
                <span className="flex-1">{t(label)}</span>
                {count === undefined ? null : <span className="text-dim text-xs">{count}</span>}
              </Link>
            );
          })}
          <Link to="/arquivo" className={row} onClick={closeDrawer}>
            <PathIcon d={ICON.archive} size={20} strokeWidth={1.8} />
            <span className="flex-1">{t("nav.archive")}</span>
          </Link>
        </nav>
        <nav aria-label={t("nav.views")} className="flex flex-col gap-0.5 px-2.5 pt-2.5">
          <div className="text-faint px-2 pt-2 pb-1.5 text-[11px] tracking-[0.06em] uppercase">{t("nav.views")}</div>
          {VISTAS.map((v) => (
            <Link key={v.id} to="/posts" search={{ vista: v.id }} onClick={closeDrawer} className="flex h-11 items-center gap-3 rounded-[10px] px-3 text-soft">
              <PathIcon d={v.d} size={20} strokeWidth={1.8} />
              <span className="flex-1">{t(v.label)}</span>
              {vistaCount[v.id] === undefined ? null : <span className="text-dim text-xs">{vistaCount[v.id]}</span>}
            </Link>
          ))}
        </nav>
        <Temas labels={labels.map(([name]) => name)} onNavigate={closeDrawer} touch className="px-[18px] pt-2.5" />
        <ContinueReading onNavigate={closeDrawer} className="mx-3 mt-3.5" />
        {isAuthor ? (
          <nav aria-label={t("nav.author")} className="flex flex-col gap-0.5 px-2.5 pt-3">
            <div className="text-muted-foreground px-2 pt-2 pb-1.5 text-[11px] tracking-wider uppercase">{t("nav.author")}</div>
            <Link to="/rascunhos" className={row} onClick={closeDrawer}>{t("nav.myPosts")}</Link>
            <Link to="/mensagens" className={row} onClick={closeDrawer}>{t("nav.messages")}</Link>
            <Link to="/dashboard" className={row} onClick={closeDrawer}>{t("nav.panel")}</Link>
            <Link to="/analytics" className={row} onClick={closeDrawer}>{t("nav.analytics")}</Link>
            <Link to="/configuracoes" className={row} onClick={closeDrawer}>{t("nav.settings")}</Link>
          </nav>
        ) : null}
        <PreferencesInline />
        </div>
        <div className="flex items-center gap-2.5 border-t px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
          <p className="text-muted-foreground flex-1 text-xs leading-snug">
            {session ? t("nav.signedInAs", session.user.name) : t("nav.signInHint")}
          </p>
          {session ? null : (
            <Link to="/login" onClick={closeDrawer} className="flex h-11 items-center rounded-[10px] border px-4 text-sm font-semibold">
              {t("nav.signIn")}
            </Link>
          )}
        </div>
      </div>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

/** The bottom navigation of the phone list (design 07): four folders, 48 px targets, the current one in green. */
export function BottomNav() {
  const t = useT();
  return (
    <nav aria-label={t("nav.bottom")} className="bg-side border-line grid grid-cols-4 border-t px-1 pt-1.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] md:hidden">
      {folders.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: to === "/" }}
          className="text-dim data-[status=active]:text-signal-soft flex min-h-12 flex-col items-center justify-center gap-0.5 text-[11px] active:scale-[0.97]"
        >
          <Icon size={22} aria-hidden="true" />
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}

/** Pages that draw their own phone header (with the menu button) and so need no bar from the shell. */
const OWN_HEADER = [/^\/$/, /^\/posts(\/|$)/, /^\/projetos(\/|$)/, /^\/(analytics|configuracoes|dashboard|rascunhos|mensagens)(\/|$)/, /^\/sobre\/?$/, /^\/curriculo\/?$/, /^\/contato\/?$/, /^\/arquivo\/?$/, /^\/design(\/|$)/];

/** The phone bar for every other page (sign-in, dashboard, the author's screens): menu button and name. */
export function MobileTopBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (OWN_HEADER.some((pattern) => pattern.test(pathname))) {return null;}
  return (
    <div className="border-line flex items-center gap-2 border-b px-3 py-2 md:hidden">
      <MenuButton />
      <span className="font-display text-lg font-extrabold">Leonardo Sarmento</span>
    </div>
  );
}
