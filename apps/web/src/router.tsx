import type { AppRouter } from "@portfolio/api/routers/index";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { toast } from "@portfolio/ui/components/toast";

import Loader from "./components/loader";
import { NotFound } from "./components/not-found";
import { RouteError } from "./components/route-error";
import { ENV } from "./env.public";
import { routeTree } from "./routeTree.gen";
import { TRPCProvider } from "./utils/trpc";

function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        // The server sanitizes its own errors (ADR 0027); a network failure has no `data` and its
        // raw message ("Failed to fetch") means nothing to a visitor.
        const message =
          error instanceof TRPCClientError && error.data && error.data.code !== "BAD_REQUEST"
            ? error.message
            : "Sem conexão com o servidor. Verifique a internet.";
        toast.error(message, {
          action: {
            label: "tentar de novo",
            onAction: () => {
              query.invalidate();
            },
          },
        });
      },
    }),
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
  const queryClient = createQueryClient();
  const trpc = createTRPCOptionsProxy({
    client: trpcClient,
    queryClient,
  });

  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    context: { trpc, queryClient },
    defaultPendingComponent: () => <Loader />,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: () => <NotFound title="Página não encontrada" />,
    Wrap: ({ children }) => (
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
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
