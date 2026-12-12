import { useHotkey } from "@tanstack/react-hotkeys";
import { useNavigate } from "@tanstack/react-router";
import type { RefObject } from "react";

import type { InboxFiltro, InboxRowModel } from "@/lib/use-inbox-filters";
import { useContactSheet } from "@/lib/contact-sheet";
import { useDrawerOpen } from "@/lib/drawer";
import { useHelpOpen } from "@/lib/help-panel";
import { useSearchOpen } from "@/lib/search-panel";

/**
 * The list's keys: J and K move to the next and previous post, / focuses the search, Esc goes back to
 * the list. They stand down while a panel, a sheet or the compose window owns the keyboard.
 */
export function useInboxHotkeys({
  rows,
  slug,
  filtro,
  panelOpen,
  shortcuts,
  filterSheetOpen,
  searchField,
}: {
  rows: Array<InboxRowModel>;
  slug: string | undefined;
  filtro: InboxFiltro;
  /** A sheet is open over the page (attachment, actions): it owns every key, Esc included. */
  panelOpen: boolean;
  /** Off while something sits over the list and owns the keyboard but not Esc (the compose window). */
  shortcuts: boolean;
  filterSheetOpen: boolean;
  searchField: RefObject<HTMLInputElement | null>;
}) {
  const navigate = useNavigate();
  const index = rows.findIndex((r) => r.original.slug === slug);
  const open = (i: number) => {
    const row = rows[i];
    if (row) {void navigate({ to: "/posts/$slug", params: { slug: row.original.slug }, search: filtro });}
  };
  // While a panel (search, help, drawer) or the compose window is open, the list's keys stand down:
  // they would change the page under it.
  // All three hooks run every time (a short-circuit would change the hook order between renders).
  const searchOpen = useSearchOpen();
  const helpOpen = useHelpOpen();
  const drawerOpen = useDrawerOpen();
  const contactOpen = useContactSheet().open;
  const owned = searchOpen || helpOpen || drawerOpen || panelOpen || filterSheetOpen || contactOpen;
  const covered = owned || !shortcuts;
  useHotkey("J", () => open(index < 0 ? 0 : Math.min(index + 1, rows.length - 1)), { enabled: !covered, meta: { name: "Próximo e-mail" } });
  useHotkey("K", () => open(Math.max(index - 1, 0)), { enabled: !covered, meta: { name: "E-mail anterior" } });
  // A panel owns Esc, the contact sheet included (it closes itself).
  useHotkey("Escape", () => void navigate({ to: "/posts", search: filtro }), { enabled: !owned, meta: { name: "Voltar à lista" } });
  useHotkey("/", () => searchField.current?.focus(), { enabled: !covered, preventDefault: true, meta: { name: "Buscar nesta lista" } });
}
