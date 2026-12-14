import { Link } from "@tanstack/react-router";
import { useT } from "@/i18n/react";
import type { ReactNode } from "react";

import { MenuButton } from "@/components/layout/mobile-nav";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; to?: string };

/**
 * The bar on top of a page: where you are on the left (the trail), what is worth knowing about it in
 * the middle (`meta`, from a wide screen up), and what you can do about it on the right (`children`:
 * the page's actions). One height for every screen, so the bars line up with the sidebar's header
 * and with the list column beside it. The phone gets the menu button in front of the trail.
 */
export function PageHeader({ trail, meta, children, className }: { trail: Array<Crumb>; meta?: ReactNode; children?: ReactNode; className?: string }) {
  const t = useT();
  return (
    <div data-ambient-inset className={cn("border-line flex h-[57px] flex-none items-center gap-3 border-b px-4 text-[13px] md:px-6", className)}>
      <span className="md:hidden"><MenuButton /></span>
      <nav aria-label={t("states.breadcrumb")} className="text-dim min-w-0 flex-1">
        <ol className="m-0 flex min-w-0 list-none items-center gap-1.5 p-0">
          {trail.map((crumb, index) => {
            const last = index === trail.length - 1;
            return (
              <li key={crumb.label} className={cn("flex items-center gap-1.5", last ? "min-w-0" : "flex-none")}>
                {crumb.to && !last ? (
                  <Link to={crumb.to} search={{}} className="hover:underline">{crumb.label}</Link>
                ) : (
                  <span aria-current={last ? "page" : undefined} title={last ? crumb.label : undefined} className={cn(last && "text-foreground truncate")}>{crumb.label}</span>
                )}
                {last ? null : <span aria-hidden="true">/</span>}
              </li>
            );
          })}
        </ol>
      </nav>
      {meta ? <div className="text-dim hidden flex-none items-center gap-3 text-xs xl:flex">{meta}</div> : null}
      {children ? <div className="flex flex-none items-center gap-2">{children}</div> : null}
    </div>
  );
}
