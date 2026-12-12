import type { AppRouter } from "@portfolio/api/routers/index";
import { Toaster } from "@portfolio/ui/components/toast";
import type { QueryClient } from "@tanstack/react-query";
import { HeadContent, Outlet, Scripts, createRootRouteWithContext, useRouterState } from "@tanstack/react-router";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";

import { CompanionBar } from "@/components/layout/companion-bar";
import { settingsOptions } from "@/lib/settings";
import { SIDEBAR_HEAD_SCRIPT } from "@/lib/sidebar";
import { SPLASH_HEAD_SCRIPT, WelcomeSplash } from "@/components/onboarding/welcome-splash";
import { ContactQueueFlusher } from "@/components/contact/contact-queue-flusher";
import { ContactSheetHost } from "@/components/contact/contact-sheet";
import { MobileDrawer, MobileTopBar } from "@/components/layout/mobile-nav";
import { AppSidebar } from "@/components/layout/sidebar";
import { GlobalShortcuts } from "@/components/layout/global-shortcuts";
import { SessionExpiredSheet } from "@/components/auth/session-expired-sheet";
import { SearchPanel } from "@/components/layout/search-panel";
import { ServiceWorkerRegister } from "@/components/layout/service-worker";

import appCss from "../index.css?url";
export interface RouterAppContext {
  trpc: TRPCOptionsProxy<AppRouter>;
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterAppContext>()({
  // The cat and the author's portrait come from the settings: loaded with the page, so the first paint already has them.
  // If they cannot be read the site still opens, with the defaults.
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsOptions(context.trpc)).catch(() => null),
  head: () => ({
    meta: [
      {
        charSet: "utf8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "Leonardo Sarmento · Portfólio",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
    ],
    // Runs before the first paint: flags a first visit so the welcome envelope is up with no flash.
    scripts: [{ children: SPLASH_HEAD_SCRIPT }, { children: SIDEBAR_HEAD_SCRIPT }],
  }),

  component: RootDocument,
});

function RootDocument() {
  // The sign-in screen is a page of its own (design 36 and 31): no sidebar, no phone bar.
  const standalone = useRouterState({ select: (state) => state.location.pathname === "/login" });
  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {standalone ? (
          <Outlet />
        ) : (
          <div className="font-ui flex h-svh flex-col text-sm">
            <CompanionBar />
            <div className="flex min-h-0 flex-1">
              <AppSidebar />
              {/* The screens of the inbox scroll inside their own columns; every other page scrolls here. */}
              <div className="flex min-w-0 flex-1 flex-col">
                <MobileTopBar />
                <div className="min-h-0 flex-1 overflow-y-auto">
                  <Outlet />
                </div>
              </div>
            </div>
          </div>
        )}
        {standalone ? null : <MobileDrawer />}
        <WelcomeSplash />
        <GlobalShortcuts />
        <SearchPanel />
        <ContactSheetHost />
        <ContactQueueFlusher />
        <ServiceWorkerRegister />
        <SessionExpiredSheet />
        <Toaster />
        <Scripts />
      </body>
    </html>
  );
}
