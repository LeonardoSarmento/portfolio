import { MenuButton } from "@/components/layout/mobile-nav";
import { PathIcon } from "@/components/ui/path-icon";
import { useT } from "@/i18n/react";

/** Phone header of the list: the menu, and the filter button with the count of active filters. */
export function InboxPhoneHeader({ ativos, onOpenFilters }: { ativos: number; onOpenFilters: () => void }) {
  const t = useT();
  return (
    <header className="flex items-center gap-1 px-2 pt-2.5 pb-1 md:hidden">
      <MenuButton />
      <span className="flex-1" />
      <button
        type="button"
        onClick={onOpenFilters}
        aria-label={t("inbox.filterAndSort")}
        aria-haspopup="dialog"
        aria-describedby={ativos > 0 ? "filtros-ativos" : undefined}
        className="relative flex size-11 items-center justify-center rounded-xl"
      >
        <PathIcon d="M4 6h16M7 12h10M10 18h4" size={22} />
        {ativos > 0 ? (
          <span aria-hidden="true" className="bg-cta absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white">
            {ativos}
          </span>
        ) : null}
        {ativos > 0 ? <span id="filtros-ativos" className="sr-only">{t("inbox.activeFilters", ativos)}</span> : null}
      </button>
    </header>
  );
}
