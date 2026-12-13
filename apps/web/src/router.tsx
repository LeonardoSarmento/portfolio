import type { AppRouter } from "@portfolio/api/routers/index";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { toast } from "@portfolio/ui/components/toast";

import Loader from "@/components/ui/loader";
import { I18nProvider, createLocaleStore } from "@/i18n/react";
import type { LocaleStore } from "@/i18n/react";
import { createTranslate } from "@/i18n/translate";
import { localeRewrite } from "@/i18n/url";
import { NotFoundPage } from "@/components/structure/not-found-page";
import { RouteError } from "@/components/ui/route-error";
import { noteSessionExpired } from "./lib/session-expired";
import { startAgentBridge } from "./lib/agent";
import { ENV } from "./env.public";
import { routeTree } from "./routeTree.gen";
import { TRPCProvider } from "./utils/trpc";

function createQueryClient(i18n: LocaleStore) {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        // An optional extra on a page (the week's visits on the panel) draws its own "unavailable" state: no toast for it.
        if (query.meta?.silent) {return;}
        // On the phone the ended session has its own sheet (board 51), not a toast.
        if (noteSessionExpired(error) && typeof window !== "undefined" && window.matchMedia("(max-width: 47.99rem)").matches) {return;}
        // The server sanitizes its own errors (ADR 0027); a network failure has no `data` and its
        // raw message ("Failed to fetch") means nothing to a visitor.
        // The server's text for these is English and internal; the person is told what it means, in their language.
        const t = createTranslate(i18n.locale);
        const codeMessages: Record<string, string> = { FORBIDDEN: t("errors.forbidden"), UNAUTHORIZED: t("errors.sessionEnded") };
        const message =
          error instanceof TRPCClientError && error.data && error.data.code !== "BAD_REQUEST"
            ? (codeMessages[error.data.code] ?? error.message)
            : t("errors.offline");
        toast.error(message, {
          action: {
            label: t("errors.retry"),
            onAction: () => {
              query.invalidate();
            },
          },
        });
      },
    }),
    mutationCache: new MutationCache({ onError: (error) => void noteSessionExpired(error) }),
    // "always": do not pause requests while the browser reports offline. A paused query shows an
    // endless spinner; trying and failing lets the error state (with "try again") appear instead.
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        networkMode: "always",
        // A missing, forbidden or invalid request will fail the same way again: retrying only
        // makes the page wait (1 s + 2 s + 4 s). Network and server failures still retry.
        retry: (count, error) =>
          count < 3 &&
          !(
            error instanceof TRPCClientError &&
            ["NOT_FOUND", "BAD_REQUEST", "UNAUTHORIZED", "FORBIDDEN", "CONFLICT"].includes(
              error.data?.code ?? "",
            )
          ),
      },
      mutations: { networkMode: "always" },
    },
  });
}

const trpcClient = createTRPCClient<AppRouter>({
  links: [
    httpBatchLink({
      url: `${ENV.VITE_SERVER_URL.replace(/\/$/, "")}/trpc`,
      fetch(url, options) {
        return fetch(url, {
          ...options,
          credentials: "include",
        });
      },
    }),
  ],
});

export const getRouter = () => {
  // Before anything renders, so every component registers with it (browser only).
  startAgentBridge();
  // The language the URL asked for: the router's rewrite fills it in as it reads each address.
  const i18n = createLocaleStore();
  const queryClient = createQueryClient(i18n);
  const trpc = createTRPCOptionsProxy({
    client: trpcClient,
    queryClient,
  });

  const router = createTanStackRouter({
    routeTree,
    rewrite: localeRewrite((locale) => { i18n.locale = locale; }, () => i18n.locale),
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    context: { trpc, queryClient, i18n },
    defaultPendingComponent: () => <Loader />,
    // The pending page only shows for a wait people can feel (200 ms), and stays long enough to be read (400 ms): no blink.
    defaultPendingMs: 200,
    defaultPendingMinMs: 400,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: () => <NotFoundPage />,
    // Every error that a boundary catches is reported here once, whichever boundary caught it.
    defaultOnCatch: (error) => console.error("[rota]", error),
    Wrap: ({ children }) => (
      <I18nProvider store={i18n}>
        <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
          {children}
        </TRPCProvider>
      </I18nProvider>
    ),
  });

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
  });

  return router;
};

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
