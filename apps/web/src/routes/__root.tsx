import type { AppRouter } from "@portfolio/api/routers/index";
import { Toaster } from "@portfolio/ui/components/toast";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { HeadContent, Outlet, Scripts, createRootRouteWithContext, useRouterState } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";

import { CompanionBar } from "../components/companion-bar";
import { SPLASH_HEAD_SCRIPT, WelcomeSplash } from "../components/welcome-splash";
import { ContactQueueFlusher } from "../components/contact-queue-flusher";
import { ContactSheetHost } from "../components/contact-sheet";
import { MobileDrawer, MobileTopBar } from "../components/mobile-nav";
import { AppSidebar } from "../components/sidebar";
import { GlobalShortcuts } from "../components/global-shortcuts";
import { SessionExpiredSheet } from "../components/session-expired-sheet";
import { SearchPanel } from "../components/search-panel";
import { ServiceWorkerRegister } from "../components/service-worker";

import appCss from "../index.css?url";
export interface RouterAppContext {
  trpc: TRPCOptionsProxy<AppRouter>;
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterAppContext>()({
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
    scripts: [{ children: SPLASH_HEAD_SCRIPT }],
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
        <TanStackRouterDevtools position="bottom-left" />
        <ReactQueryDevtools position="bottom" buttonPosition="bottom-right" />
        <Scripts />
      </body>
    </html>
  );
}
