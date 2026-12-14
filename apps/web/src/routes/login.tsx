import { createFileRoute } from "@tanstack/react-router";

import { titleHead } from "@/lib/page-head";
import { NO_INDEX } from "@/lib/seo";
import { LoginScreen } from "@/components/auth/login-screen";

export const Route = createFileRoute("/login")({
  head: titleHead("pages.login", NO_INDEX),
  // Read from the router, not `window`: this route renders on the server too.
  // `?cadastro` (empty) or `?cadastro=true` opens the bootstrap form; anything else is ignored.
  validateSearch: (s: Record<string, unknown>): { cadastro?: true } =>
    s.cadastro === "" || s.cadastro === true || s.cadastro === "true" ? { cadastro: true } : {},
  component: RouteComponent,
});

// ADR 0020: sign-up is closed by default. The tab is only reachable with `/login?cadastro` during the
// bootstrap window (the server needs ALLOW_SIGNUP=true).
function RouteComponent() {
  const bootstrap = Route.useSearch().cadastro === true;
  // `key` remounts on /login <-> /login?cadastro, so the form follows the URL.
  return <LoginScreen key={String(bootstrap)} bootstrap={bootstrap} />;
}
