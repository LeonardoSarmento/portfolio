import { Link, useRouter } from "@tanstack/react-router";

import { StatusPage } from "@/components/structure/status-page";
import { btnGhost, btnPrimary } from "@/components/ui/button-styles";
import { useT } from "@/i18n/react";

/**
 * The page for an address that leads nowhere, or a record that is gone. The default for the whole router; a
 * route that knows more (a post, a project, a message) passes its own `title` and `hint`.
 */
export function NotFoundPage({ title, hint, className }: { title?: string; hint?: string; className?: string }) {
  const router = useRouter();
  const t = useT();
  return (
    <StatusPage
      tone="warning"
      code="404"
      title={title ?? t("notFound.title")}
      text={hint ?? t("notFound.text")}
      className={className}
      actions={
        <>
          <Link to="/posts" search={{}} className={btnPrimary}>{t("notFound.inbox")}</Link>
          <button type="button" onClick={() => router.history.back()} className={btnGhost}>{t("notFound.back")}</button>
          <button type="button" onClick={() => void import("@/lib/search-panel").then((m) => m.openSearch())} className={btnGhost}>
            {t("notFound.search")} <kbd className="border-line-3 rounded-sm border px-1.5 text-[11px]">Ctrl K</kbd>
          </button>
        </>
      }
    />
  );
}
