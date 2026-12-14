/** The part of a post the author's list filters on. */
export type DraftRow = { id: string; slug: string; subject: string; status: string; labels: Array<string>; updatedAt: unknown };

export type DraftTab = "todos" | "rascunhos" | "publicados";
export type DraftOrder = "recentes" | "antigos" | "titulo";
export type DraftFilters = { tab: DraftTab; order: DraftOrder; themes: Array<string>; de?: string; ate?: string; query: string };

/** Whether a post was touched inside the period; both ends are inclusive local days (yyyy-mm-dd), either may be open. */
export function inPeriod(updatedAt: unknown, de: string | undefined, ate: string | undefined) {
  const at = new Date(updatedAt as string).getTime();
  if (de && at < new Date(`${de}T00:00:00`).getTime()) {return false;}
  if (ate && at > new Date(`${ate}T23:59:59.999`).getTime()) {return false;}
  return true;
}

const inTab = (post: DraftRow, tab: DraftTab) => (tab === "todos" ? true : tab === "publicados" ? post.status === "published" : post.status !== "published");

/** The rows the author's list shows: the tab, the themes (any of them), the period and the search text, in the chosen order. */
export function filterDrafts<T extends DraftRow>(items: ReadonlyArray<T>, filters: DraftFilters): Array<T> {
  const needle = filters.query.trim().toLowerCase();
  const time = (post: T) => new Date(post.updatedAt as string).getTime();
  return items
    .filter((post) => inTab(post, filters.tab))
    .filter((post) => filters.themes.length === 0 || filters.themes.some((theme) => post.labels.includes(theme)))
    .filter((post) => inPeriod(post.updatedAt, filters.de, filters.ate))
    .filter((post) => !needle || `${post.subject} ${post.slug} ${post.labels.join(" ")}`.toLowerCase().includes(needle))
    .sort((a, b) => (filters.order === "titulo" ? a.subject.localeCompare(b.subject, "pt-BR") : filters.order === "antigos" ? time(a) - time(b) : time(b) - time(a)));
}
