import { CatchBoundary, useRouterState } from "@tanstack/react-router";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { useI18n } from "@/i18n/react";
import type { ReactNode } from "react";

/**
 * A cover for one piece of a page: if it throws, only that piece falls back (to nothing with `silent`, to a short
 * line with a retry otherwise) and the rest of the page keeps working. It tries again by itself when the route changes.
 */
export function SectionBoundary({ children, label, silent = false, fallback }: { children: ReactNode; label?: string; silent?: boolean; fallback?: ReactNode }) {
  const { t, locale } = useI18n();
  const href = useRouterState({ select: (state) => state.location.href });
  return (
    <CatchBoundary
      getResetKey={() => href}
      onCatch={(error) => console.error(`[${label ?? "seção"}]`, error)}
      errorComponent={({ reset }) =>
        silent ? null : (
          (fallback ?? (
            <div role="alert" className="border-line text-dim flex items-center gap-3 rounded-xl border px-4 py-3 text-[13px]">
              {/* The label is written in the original language: other languages say "this part" instead of mixing languages. */}
              <span className="min-w-0 flex-1">{t("states.sectionFailed", label && locale === DEFAULT_LOCALE ? label : t("states.thisPart"))}</span>
              <button type="button" onClick={reset} className="text-foreground underline underline-offset-2">{t("common.retry")}</button>
            </div>
          ))
        )
      }
    >
      {children}
    </CatchBoundary>
  );
}
