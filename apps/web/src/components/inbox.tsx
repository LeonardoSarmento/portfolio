import { Link, useNavigate } from "@tanstack/react-router";
import { useHotkey } from "@tanstack/react-hotkeys";
import {
  createColumnHelper,
  createSortedRowModel,
  flexRender,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import type { ReactNode } from "react";

import { SideNav } from "@/components/side-nav";
import { useSearchOpen } from "@/lib/search-panel";
import { usePosts } from "@/lib/posts";
import type { Post } from "@/lib/posts";

const _features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns,
});
const col = createColumnHelper<typeof _features, Post>();
const columns = col.columns([
  col.accessor("from", { header: "De" }),
  col.accessor("subject", { header: "Assunto" }),
  col.accessor("date", { header: "Data" }),
]);

export function Inbox({
  label,
  slug,
  children,
}: {
  label?: string;
  slug?: string;
  children: ReactNode;
}) {
  const { data: posts } = usePosts();
  const labels = [...new Set(posts.flatMap((p) => p.labels))];
  const data = label ? posts.filter((p) => p.labels.includes(label)) : posts;
  const navigate = useNavigate();

  const table = useTable<typeof _features, Post>({
    features: _features,
    columns,
    data,
    initialState: { sorting: [{ id: "date", desc: true }] },
  });

  const rows = table.getRowModel().rows;
  // On phones the list and the reading pane are separate screens (H11).
  const reading = slug !== undefined;
  const index = rows.findIndex((r) => r.original.slug === slug);
  const open = (i: number) => {
    const row = rows[i];
    if (row) {void navigate({ to: "/posts/$slug", params: { slug: row.original.slug }, search: { label } });}
  };
  useHotkey("J", () => open(index < 0 ? 0 : Math.min(index + 1, rows.length - 1)));
  useHotkey("K", () => open(Math.max(index - 1, 0)));
  // While the search panel is open, Esc closes it and must not also send the reader home.
  const searching = useSearchOpen();
  useHotkey("Escape", () => void navigate({ to: "/", search: { label } }), { enabled: !searching });

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)] overflow-hidden md:grid-cols-[var(--side-w,12rem)_22rem_1fr]">
      <div className="hidden md:block">
      <SideNav>
        <p className="text-muted-foreground mt-4 px-2 text-xs uppercase">Labels</p>
        {labels.map((l) => (
          <Link
            key={l}
            to="/"
            search={{ label: l }}
            className="block rounded px-2 py-1.5 data-[status=active]:bg-muted"
          >
            {l}
          </Link>
        ))}
      </SideNav>
      </div>
      <div className={`flex min-h-0 flex-col border-r ${reading ? "hidden md:flex" : ""}`}>
      <nav
        aria-label="Labels"
        className="flex gap-2 overflow-x-auto border-b px-3 py-2 text-xs md:hidden"
      >
        <Link
          to="/"
          search={{}}
          activeOptions={{ exact: true, includeSearch: true }}
          className="bg-muted data-[status=active]:bg-primary data-[status=active]:text-primary-foreground rounded px-2 py-1 whitespace-nowrap"
        >
          Todos
        </Link>
        {labels.map((l) => (
          <Link
            key={l}
            to="/"
            search={{ label: l }}
            className="bg-muted data-[status=active]:bg-primary data-[status=active]:text-primary-foreground rounded px-2 py-1 whitespace-nowrap"
          >
            {l}
          </Link>
        ))}
      </nav>
      <ul className="overflow-y-auto">
        <li className="text-muted-foreground flex gap-3 border-b px-3 py-2 text-xs">
          {table.getHeaderGroups()[0]?.headers
            .filter((h) => h.column.id === "date")
            .map((h) => (
              <button key={h.id} onClick={h.column.getToggleSortingHandler()}>
                Ordenar por data {h.column.getIsSorted() === "asc" ? "↑" : "↓"}
              </button>
            ))}
        </li>
        {rows.length === 0 ? (
          <li className="text-muted-foreground px-3 py-6 text-sm">
            Nenhum e-mail aqui.{" "}
            {label ? (
              <Link to="/" search={{}} className="underline">
                Ver todos
              </Link>
            ) : null}
          </li>
        ) : null}
        {table.getRowModel().rows.map((row) => (
          <li key={row.id} className="border-b">
            <Link
              to="/posts/$slug"
              params={{ slug: row.original.slug }}
              search={{ label }}
              className="hover:bg-muted data-[status=active]:bg-muted block px-3 py-3"
            >
              <div className="flex justify-between gap-2 text-sm">
                {row.getAllCells().map((cell) =>
                  cell.column.id === "subject" ? null : (
                    <span
                      key={cell.id}
                      className={cell.column.id === "from" ? "font-semibold" : "text-muted-foreground text-xs"}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </span>
                  ),
                )}
              </div>
              <div className="truncate text-sm">{row.original.subject}</div>
              <div className="text-muted-foreground truncate text-xs">{row.original.preview}</div>
            </Link>
          </li>
        ))}
      </ul>
      </div>
      <main className={`overflow-y-auto p-4 md:p-8 ${reading ? "" : "hidden md:block"}`}>
        {reading ? (
          <Link
            to="/"
            search={{ label }}
            className="text-muted-foreground mb-4 block text-sm md:hidden"
          >
            ← Caixa de entrada
          </Link>
        ) : null}
        {children}
      </main>
    </div>
  );
}
