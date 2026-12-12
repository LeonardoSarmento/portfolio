import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AuthorRouteError } from "@/components/ui/route-error";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/_auth")({
  ssr: false,
  errorComponent: AuthorRouteError,
  component: AuthLayout,
  beforeLoad: async ({ context }) => {
    const session = await authClient.getSession();
    if (!session.data) {
      throw redirect({
        to: "/login",
      });
    }
    // A session is not enough: only the author has these screens (the server decides, ADR 0016).
    const me = await context.queryClient.fetchQuery({ ...context.trpc.me.queryOptions(), staleTime: 0 });
    if (!me.author) {
      throw redirect({ to: "/" });
    }
    return { session };
  },
});

function AuthLayout() {
  return <Outlet />;
}
