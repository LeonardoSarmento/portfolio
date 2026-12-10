import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { SignInForm } from "@/components/sign-in-form";
import { SignUpForm } from "@/components/sign-up-form";

export const Route = createFileRoute("/login")({
  // `?cadastro` (sem valor) liga o modo de cadastro. Ler pelo router, não por `window`, para o SSR não quebrar.
  validateSearch: (search: Record<string, unknown>): { cadastro?: true } =>
    "cadastro" in search ? { cadastro: true } : {},
  component: RouteComponent,
});

// ADR 0020: sign-up is closed by default. The form is only reachable with
// `/login?cadastro` during the bootstrap window (server needs ALLOW_SIGNUP=true).
function RouteComponent() {
  const bootstrap = Route.useSearch().cadastro === true;
  const [showSignIn, setShowSignIn] = useState(!bootstrap);

  return showSignIn ? (
    <SignInForm onSwitchToSignUp={bootstrap ? () => setShowSignIn(false) : undefined} />
  ) : (
    <SignUpForm onSwitchToSignIn={() => setShowSignIn(true)} />
  );
}
