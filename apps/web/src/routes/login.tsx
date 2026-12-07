import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";

export const Route = createFileRoute("/login")({
  component: RouteComponent,
});

// ADR 0020: sign-up is closed by default. The form is only reachable with
// `/login?cadastro` during the bootstrap window (server needs ALLOW_SIGNUP=true).
function RouteComponent() {
  const bootstrap = new URLSearchParams(window.location.search).has("cadastro");
  const [showSignIn, setShowSignIn] = useState(!bootstrap);

  return showSignIn ? (
    <SignInForm onSwitchToSignUp={bootstrap ? () => setShowSignIn(false) : undefined} />
  ) : (
    <SignUpForm onSwitchToSignIn={() => setShowSignIn(true)} />
  );
}
