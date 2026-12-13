import { Link, useRouter } from "@tanstack/react-router";

import { useT } from "@/i18n/react";
import { StatusPage } from "@/components/structure/status-page";
import { btnGhost, btnPrimary } from "@/components/ui/button-styles";
import { authClient } from "@/lib/auth-client";

/**
 * The page for a screen the person may not open. `unauthorized` is the other half of it: there is no session
 * (it ended while the page was open), so the way forward is to sign in; a signed-in account that is not the
 * author's is told so, and can leave it or sign in with another.
 */
export function ForbiddenPage({ unauthorized = false }: { unauthorized?: boolean }) {
  const router = useRouter();
  const t = useT();
  if (unauthorized) {
    return (
      <StatusPage
        tone="warning"
        code="401"
        title={t("states.sessionEnded")}
        text={t("states.signInAgain")}
        actions={<Link to="/login" className={btnPrimary}>{t("nav.signIn")}</Link>}
      />
    );
  }
  return (
    <StatusPage
      tone="warning"
      code="403"
      title={t("states.noPermission")}
      text={t("states.authorOnly")}
      actions={
        <>
          <Link to="/posts" search={{}} className={btnPrimary}>{t("states.backHome")}</Link>
          <button
            type="button"
            onClick={() => void authClient.signOut().then(() => router.navigate({ to: "/login" }))}
            className={btnGhost}
          >
            {t("states.switchAccount")}
          </button>
        </>
      }
    />
  );
}
