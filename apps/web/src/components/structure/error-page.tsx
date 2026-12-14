import { Link, useRouter } from "@tanstack/react-router";

import { useT } from "@/i18n/react";
import type { TextKey } from "@/i18n/translate";
import { ForbiddenPage } from "@/components/structure/forbidden-page";
import { StatusPage } from "@/components/structure/status-page";
import { btnGhost, btnPrimary } from "@/components/ui/button-styles";
import Loader from "@/components/ui/loader";
import { describeError, isCancelled } from "@/lib/errors";
import type { ErrorKind } from "@/lib/errors";

/** What each kind of failure says. The cause itself is for the logs: the page never repeats the server's text. */
const TEXT = { network: "states.network", server: "states.server", unknown: "states.unknown" } as const satisfies Record<Exclude<ErrorKind, "forbidden" | "unauthorized">, TextKey>;

/**
 * The page for a route that failed to load: the same one wherever the failure happened (the root, a layout, a
 * screen). A refused permission and an ended session get their own pages; a replaced navigation is not an error.
 */
export function ErrorPage({ error, reset }: { error: unknown; reset?: () => void }) {
  const router = useRouter();
  const t = useT();
  if (isCancelled(error)) {
    return <Loader />;
  }
  const info = describeError(error);
  if (info.kind === "forbidden" || info.kind === "unauthorized") {
    return <ForbiddenPage unauthorized={info.kind === "unauthorized"} />;
  }
  return (
    <StatusPage
      tone="danger"
      code={info.status ? t("states.errorCode", info.status) : t("states.error")}
      title={t("states.errorTitle")}
      text={t(TEXT[info.kind])}
      actions={
        <>
          <button
            type="button"
            onClick={() => {
              reset?.();
              void router.invalidate();
            }}
            className={btnPrimary}
          >
            {t("common.retry")}
          </button>
          <button type="button" onClick={() => router.history.back()} className={btnGhost}>{t("states.back")}</button>
          <Link to="/" className={btnGhost}>{t("states.home")}</Link>
        </>
      }
    >
      {import.meta.env.DEV ? (
        <details className="border-line bg-card/60 mt-3 w-full rounded-xl border px-4 py-3 text-left text-xs">
          <summary className="text-dim cursor-pointer select-none">{t("states.details")}</summary>
          <pre className="text-faint m-0 mt-2 max-h-48 overflow-auto font-mono whitespace-pre-wrap">{info.status ? `HTTP ${info.status}\n` : ""}{info.message}</pre>
        </details>
      ) : null}
    </StatusPage>
  );
}
