import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";

export const Route = createFileRoute("/login")({
  // Read from the router, not `window`: this route renders on the server too.
  // `?cadastro` (empty) or `?cadastro=true` opens the bootstrap form; anything else is ignored.
  validateSearch: (s: Record<string, unknown>): { cadastro?: true } =>
    s.cadastro === "" || s.cadastro === true || s.cadastro === "true" ? { cadastro: true } : {},
  component: RouteComponent,
});

// ADR 0020: sign-up is closed by default. The form is only reachable with
// `/login?cadastro` during the bootstrap window (server needs ALLOW_SIGNUP=true).
function RouteComponent() {
  const bootstrap = Route.useSearch().cadastro === true;
  // `key` remounts on /login <-> /login?cadastro, so the initial form follows the URL.
  return <LoginScreen key={String(bootstrap)} bootstrap={bootstrap} />;
}

function LoginScreen({ bootstrap }: { bootstrap: boolean }) {
  const [showSignIn, setShowSignIn] = useState(!bootstrap);

  return showSignIn ? (
    <SignInForm onSwitchToSignUp={bootstrap ? () => setShowSignIn(false) : undefined} />
  ) : (
    <SignUpForm onSwitchToSignIn={() => setShowSignIn(true)} />
  );
}
