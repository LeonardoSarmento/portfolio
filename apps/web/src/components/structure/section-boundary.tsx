import { CatchBoundary, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

/**
 * A cover for one piece of a page: if it throws, only that piece falls back (to nothing with `silent`, to a short
 * line with a retry otherwise) and the rest of the page keeps working. It tries again by itself when the route changes.
 */
export function SectionBoundary({ children, label, silent = false, fallback }: { children: ReactNode; label?: string; silent?: boolean; fallback?: ReactNode }) {
  const href = useRouterState({ select: (state) => state.location.href });
  return (
    <CatchBoundary
      getResetKey={() => href}
      onCatch={(error) => console.error(`[${label ?? "seção"}]`, error)}
      errorComponent={({ reset }) =>
        silent ? null : (
          (fallback ?? (
            <div role="alert" className="border-line text-dim flex items-center gap-3 rounded-xl border px-4 py-3 text-[13px]">
              <span className="min-w-0 flex-1">Não foi possível mostrar {label ?? "esta parte"} agora.</span>
              <button type="button" onClick={reset} className="text-foreground underline underline-offset-2">Tentar de novo</button>
            </div>
          ))
        )
      }
    >
      {children}
    </CatchBoundary>
  );
}
