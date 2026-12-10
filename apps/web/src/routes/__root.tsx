import type { AppRouter } from "@portfolio/api/routers/index";
import { Toaster } from "@portfolio/ui/components/toast";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { HeadContent, Outlet, Scripts, createRootRouteWithContext } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";

import { ContactQueueFlusher } from "../components/contact-queue-flusher";
import { MobileDrawer, MobileTopBar } from "../components/mobile-nav";
import { AppSidebar } from "../components/sidebar";
import { GlobalShortcuts } from "../components/global-shortcuts";
import { SessionExpiredSheet } from "../components/session-expired-sheet";
import { SearchPanel } from "../components/search-panel";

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
        title: "My App",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),

  component: RootDocument,
});

function RootDocument() {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        <div className="font-ui flex h-svh text-sm">
          <AppSidebar />
          {/* The screens of the inbox scroll inside their own columns; every other page scrolls here. */}
          <div className="flex min-w-0 flex-1 flex-col">
            <MobileTopBar />
            <div className="min-h-0 flex-1 overflow-y-auto">
              <Outlet />
            </div>
          </div>
        </div>
        <MobileDrawer />
        <GlobalShortcuts />
        <SearchPanel />
        <ContactQueueFlusher />
        <SessionExpiredSheet />
        <Toaster />
        <TanStackRouterDevtools position="bottom-left" />
        <ReactQueryDevtools position="bottom" buttonPosition="bottom-right" />
        <Scripts />
      </body>
    </html>
  );
}
