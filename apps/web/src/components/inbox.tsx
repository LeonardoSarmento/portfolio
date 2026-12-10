import { useSuspenseQuery } from "@tanstack/react-query";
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

import { BotAvatar } from "@/components/bot-avatar";
import { postsQueryOptions } from "@/lib/posts";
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

type InboxProps = {
  /** Label usada para filtrar a lista. Sem ela, mostra todos os posts. Vem de `search.label` na URL. */
  label?: string;
  /** Slug do post aberto, para destacá-lo e para a navegação J/K partir dele. Sem slug, J abre o primeiro. */
  slug?: string;
  /** Conteúdo do painel de leitura (à direita da lista): o post aberto ou o estado vazio. */
  children: ReactNode;
};

/**
 * Caixa de entrada em três colunas (labels, lista, leitura). Atalhos: J/K navegam entre posts
 * e Esc volta à lista, mantendo a label ativa.
 */
export function Inbox({ label, slug, children }: InboxProps) {
  const { data: posts } = useSuspenseQuery(postsQueryOptions);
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
  const index = rows.findIndex((r) => r.original.slug === slug);
  const open = (i: number) => {
    const row = rows[i];
    if (row) {
      void navigate({ to: "/posts/$slug", params: { slug: row.original.slug }, search: { label } });
    }
  };
  useHotkey("J", () => open(index < 0 ? 0 : Math.min(index + 1, rows.length - 1)));
  useHotkey("K", () => open(Math.max(index - 1, 0)));
  useHotkey("Escape", () => void navigate({ to: "/", search: { label } }));

  return (
    <div className="grid h-full grid-cols-[12rem_22rem_1fr] overflow-hidden">
      <nav className="border-r p-3 text-sm">
        <div className="mb-3 flex items-center gap-2 px-2">
          <BotAvatar size={28} />
          <span className="font-heading font-semibold">Leonardo</span>
        </div>
        <Link to="/" search={{}} className="block rounded px-2 py-1.5 font-medium">
          Caixa de entrada
        </Link>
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
      </nav>
      <ul className="overflow-y-auto border-r">
        <li className="text-muted-foreground flex gap-3 border-b px-3 py-2 text-xs">
          {table
            .getHeaderGroups()[0]
            ?.headers.filter((h) => h.column.id === "date")
            .map((h) => (
              <button key={h.id} onClick={h.column.getToggleSortingHandler()}>
                Ordenar por data {h.column.getIsSorted() === "asc" ? "↑" : "↓"}
              </button>
            ))}
        </li>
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
                      className={
                        cell.column.id === "from"
                          ? "font-semibold"
                          : "text-muted-foreground text-xs"
                      }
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
      <main className="overflow-y-auto p-8">{children}</main>
    </div>
  );
}
