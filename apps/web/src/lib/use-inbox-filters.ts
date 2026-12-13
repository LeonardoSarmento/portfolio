import { useState } from "react";

import { useT } from "@/i18n/react";
import type { Sort } from "@/components/posts/mobile-sheets";
import type { Vista } from "@/lib/library";
import { dayOf, labelsOf } from "@/lib/posts";
import type { ListSearch, Post } from "@/lib/posts";

export type InboxRowModel = { id: string; original: Post };
export type InboxFiltro = ListSearch & { vista?: Vista };
export type InboxTab = "all" | "unread" | "starred";

type Reads = { has: (slug: string) => boolean };
type Triage = { isArchived: (slug: string) => boolean; isStarred: (slug: string) => boolean };

/**
 * Which posts the list shows, and in what order. The URL carries the labels, the period and the view
 * (ADR 0014); the list itself carries the unread and starred switches, the search term and the sort.
 */
export function useInboxFilters({
  posts,
  read,
  later,
  triage,
  online,
  labelsCsv,
  de,
  ate,
  vista,
}: {
  posts: Array<Post>;
  read: Reads;
  later: Reads;
  triage: Triage;
  online: boolean;
  labelsCsv?: string;
  de?: string;
  ate?: string;
  vista?: Vista;
}) {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);
  const [term, setTerm] = useState("");
  const [sort, setSort] = useState<Sort>("recent");

  // Every label in use, for the chips and the colours.
  const labels = [...new Set(posts.flatMap((p) => p.labels))];
  // The URL's filters (ADR 0014). `filtro` is what every link to this list carries along.
  const labelList = labelsOf(labelsCsv);
  const filtro: InboxFiltro = { labels: labelsCsv, de, ate, vista };
  // Active filters, for the count on the phone's filter button (the sheet's "Limpar" resets the same ones).
  const ativos = labelList.length + (de ? 1 : 0) + (ate ? 1 : 0) + (unreadOnly ? 1 : 0) + (sort !== "recent" ? 1 : 0);

  const needle = term.trim().toLowerCase();
  const data = posts
    // Archived posts leave every list but their own view, "Arquivadas", where they can be put back.
    .filter((p) => (vista === "arquivadas" ? triage.isArchived(p.slug) : !triage.isArchived(p.slug)))
    // p.date is dayOf(publishedAt), the author's day in São Paulo (lib/posts.ts), so ISO strings compare by day.
    .filter((p) => labelList.every((l) => p.labels.includes(l)))
    .filter((p) => (de ? p.date >= de : true))
    .filter((p) => (ate ? p.date <= ate : true))
    .filter((p) => (unreadOnly ? !read.has(p.slug) : true))
    .filter((p) => (starredOnly ? triage.isStarred(p.slug) : true))
    .filter((p) => (vista === "nao-lidas" ? !read.has(p.slug) : vista === "favoritos" ? triage.isStarred(p.slug) : vista === "ler-depois" ? later.has(p.slug) : true))
    .filter((p) => (needle ? `${p.subject} ${p.preview}`.toLowerCase().includes(needle) : true));

  // The list only sorts, so it is a plain sort, not a table (docs: decision 16, ADR 0018).
  const rows: Array<InboxRowModel> = [...data]
    .sort((a, b) => (sort === "old" ? a.date.localeCompare(b.date) : sort === "short" ? a.preview.length - b.preview.length : b.date.localeCompare(a.date)))
    .map((original) => ({ id: original.slug, original }));
  // Offline (board 44), a post is kept on the device once it was opened (sw.js caches what was read):
  // those come first, under "Salvos para ler offline"; the rest need a connection.
  if (!online) {rows.sort((a, b) => Number(read.has(b.id)) - Number(read.has(a.id)));}

  // The phone tabs (board 07): Todos, Não lidas and Favoritos. They drive the same two filters as the sheet.
  const tab: InboxTab = unreadOnly ? "unread" : starredOnly ? "starred" : "all";
  const pickTab = (t: InboxTab) => {
    setUnreadOnly(t === "unread");
    setStarredOnly(t === "starred");
  };

  const unreadCount = posts.filter((p) => !triage.isArchived(p.slug) && !read.has(p.slug)).length;

  const t = useT();
  const today = dayOf(new Date().toISOString());
  /** The day group a row sits under: "Hoje", "Esta semana", "Mais antigos", or the offline groups (in the page's language). */
  const groupOf = (day: string, slug: string) => {
    if (!online) {return read.has(slug) ? t("archive.offlineSaved") : t("archive.offlineNeedConnection");}
    const age = (Date.parse(today) - Date.parse(day)) / 86_400_000;
    return age <= 0 ? t("archive.groupToday") : age <= 7 ? t("archive.groupWeek") : t("archive.groupOlder");
  };

  return {
    labels,
    labelList,
    filtro,
    ativos,
    unreadOnly,
    setUnreadOnly,
    term,
    setTerm,
    sort,
    setSort,
    needle,
    rows,
    tab,
    pickTab,
    unreadCount,
    groupOf,
  };
}
