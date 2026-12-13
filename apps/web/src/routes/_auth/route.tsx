import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AuthorRouteError } from "@/components/ui/route-error";
import { ForbiddenError } from "@/lib/errors";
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
    // Signed in, but not the author: the page says so (403) instead of sending the person somewhere else.
    if (!me.author) {
      throw new ForbiddenError();
    }
    return { session };
  },
});

/** The author's screens (panel, drafts, editor, messages, settings, analytics) are in Portuguese: say so to screen readers. */
function AuthLayout() {
  return (
    <div lang="pt-BR" className="contents">
      <Outlet />
    </div>
  );
}
