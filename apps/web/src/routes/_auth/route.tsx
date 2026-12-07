import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AuthorRouteError } from "@/components/route-error";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/_auth")({
  ssr: false,
  errorComponent: AuthorRouteError,
  component: AuthLayout,
  beforeLoad: async () => {
    const session = await authClient.getSession();
    if (!session.data) {
      throw redirect({
        to: "/login",
      });
    }
    return { session };
  },
});

function AuthLayout() {
  return <Outlet />;
}
