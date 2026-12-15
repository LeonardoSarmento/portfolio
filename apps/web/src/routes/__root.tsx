import type { AppRouter } from "@portfolio/api/routers/index";
import type { QueryClient } from "@tanstack/react-query";
import { HeadContent, Outlet, Scripts, createRootRouteWithContext, useRouter, useRouterState } from "@tanstack/react-router";

import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";

import type { LocaleStore } from "@/i18n/react";
import { createTranslate } from "@/i18n/translate";
import { SectionBoundary } from "@/components/structure/section-boundary";
import { Deferred } from "@/components/structure/deferred";
import { RootErrorComponent } from "@/components/structure/root-error";
import { CompanionBar } from "@/components/layout/companion-bar";
import { settingsOptions } from "@/lib/settings";
import { SIDEBAR_HEAD_SCRIPT } from "@/lib/sidebar";
import { languageLinks } from "@/i18n/seo";
import { SITE_URL } from "@/lib/site";
import { pageMeta, siteJsonLd } from "@/lib/seo";
import { THEME_HEAD_SCRIPT } from "@/lib/theme";
import { FONT_PRELOADS } from "@/lib/fonts";
import { SPLASH_HEAD_SCRIPT, WelcomeSplash } from "@/components/onboarding/welcome-splash";
import { ContactQueueFlusher } from "@/components/contact/contact-queue-flusher";
import { MobileDrawer, MobileTopBar } from "@/components/layout/mobile-nav";
import { AppSidebar } from "@/components/layout/sidebar";
import { ServiceWorkerRegister } from "@/components/layout/service-worker";
import { AnalyticsTracker } from "@/components/layout/analytics-tracker";

import appCss from "../index.css?url";
export interface RouterAppContext {
  trpc: TRPCOptionsProxy<AppRouter>;
  queryClient: QueryClient;
  /** The language of the address being served (filled in by the router's URL rewrite). */
  i18n: LocaleStore;
}

const loadToaster = () => import("@portfolio/ui/components/toast").then((m) => ({ default: m.Toaster }));
const loadShortcuts = () => import("@/components/layout/global-shortcuts").then((m) => ({ default: m.GlobalShortcuts }));
const loadSearch = () => import("@/components/layout/search-panel").then((m) => ({ default: m.SearchPanel }));
const loadContactSheet = () => import("@/components/contact/contact-sheet").then((m) => ({ default: m.ContactSheetHost }));
const loadSessionSheet = () => import("@/components/auth/session-expired-sheet").then((m) => ({ default: m.SessionExpiredSheet }));

export const Route = createRootRouteWithContext<RouterAppContext>()({
  // The cat and the author's portrait come from the settings: loaded with the page, so the first paint already has them.
  // If they cannot be read the site still opens, with the defaults.
  loader: ({ context, location }) => {
    // Development only: `?__erro=raiz` makes the root fail, to see the error page the way a visitor would (the proofs use it).
    if (import.meta.env.DEV && (location.search as Record<string, unknown>).__erro === "raiz") {
      throw new Error("Erro de teste na raiz (só em desenvolvimento).");
    }
    return context.queryClient.ensureQueryData(settingsOptions(context.trpc)).catch(() => null);
  },
  head: ({ match, matches }) => {
    const locale = match.context.i18n.locale;
    const t = createTranslate(locale);
    const leaf = matches.at(-1) ?? match;
    return {
    meta: [
      {
        charSet: "utf8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: t("brand.title"),
      },
      // Google Search Console: proves the site is the owner's. Only when `VITE_GOOGLE_SITE_VERIFICATION` is set (a DNS record works too).
      ...(import.meta.env.VITE_GOOGLE_SITE_VERIFICATION ? [{ name: "google-site-verification", content: String(import.meta.env.VITE_GOOGLE_SITE_VERIFICATION) }] : []),
      // Description and social card of the site; a page with its own (a post) overrides them.
      ...pageMeta({ title: t("brand.title"), description: t("brand.description"), path: leaf.pathname, locale, siteName: t("brand.name") }),
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      ...FONT_PRELOADS,
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
      // The same page in each language, and which address is this one: the deepest match knows the page.
      ...languageLinks(SITE_URL, (matches.at(-1) ?? match).pathname, match.context.i18n.locale),
    ],
    // Runs before the first paint: flags a first visit so the welcome envelope is up with no flash.
    scripts: [
      { children: THEME_HEAD_SCRIPT },
      { children: SPLASH_HEAD_SCRIPT },
      { children: SIDEBAR_HEAD_SCRIPT },
      siteJsonLd({ name: t("brand.name"), description: t("brand.description"), locale, jobTitle: t("brand.jobTitle"), offer: t("brand.offer") }),
    ],
    };
  },

  // The document (html, head, scripts) is the shell: it also wraps the error and not-found pages of the root, so a failure
  // there still has its styles. The application's frame (sidebar, top bar) is the component.
  shellComponent: RootShell,
  component: RootFrame,
  errorComponent: RootErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  const { i18n } = useRouter().options.context as RouterAppContext;
  return (
    <html lang={i18n.locale} className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootFrame() {
  // The sign-in screen is a page of its own (design 36 and 31): no sidebar, no phone bar.
  const standalone = useRouterState({ select: (state) => state.location.pathname === "/login" });
  return (
    <>
        {standalone ? (
          <Outlet />
        ) : (
          <div className="font-ui flex h-svh flex-col text-sm">
            <SectionBoundary silent label="a barra do companheiro"><CompanionBar /></SectionBoundary>
            <div className="flex min-h-0 flex-1">
              <SectionBoundary silent label="a barra lateral"><AppSidebar /></SectionBoundary>
              {/* The screens of the inbox scroll inside their own columns; every other page scrolls here. */}
              <div className="flex min-w-0 flex-1 flex-col">
                <SectionBoundary silent label="a barra do celular"><MobileTopBar /></SectionBoundary>
                <div data-scroll-root className="min-h-0 flex-1 overflow-y-auto">
                  <Outlet />
                </div>
              </div>
            </div>
          </div>
        )}
        {standalone ? null : <MobileDrawer />}
        <SectionBoundary silent label="a abertura"><WelcomeSplash /></SectionBoundary>
        <SectionBoundary silent label="os atalhos"><Deferred load={loadShortcuts} after={200} /></SectionBoundary>
        <SectionBoundary silent label="a busca"><Deferred load={loadSearch} after={80} /></SectionBoundary>
        <SectionBoundary silent label="o contato"><Deferred load={loadContactSheet} /></SectionBoundary>
        <ContactQueueFlusher />
        <ServiceWorkerRegister />
        <AnalyticsTracker />
        <Deferred load={loadSessionSheet} after={320} />
        <Deferred load={loadToaster} settled after={300} />
    </>
  );
}
