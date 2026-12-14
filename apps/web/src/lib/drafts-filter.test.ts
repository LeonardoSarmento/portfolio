import { describe, expect, it } from "vite-plus/test";

import { filterDrafts } from "./drafts-filter";
import type { DraftFilters, DraftRow } from "./drafts-filter";

const row = (id: string, over: Partial<DraftRow> = {}): DraftRow => ({ id, slug: id, subject: `Post ${id}`, status: "draft", labels: [], updatedAt: "2026-12-01T12:00:00.000Z", ...over });
const all: DraftFilters = { tab: "todos", order: "recentes", themes: [], query: "" };

describe("filterDrafts", () => {
  const items = [
    row("a", { status: "published", labels: ["stack"], updatedAt: "2026-12-03T12:00:00.000Z" }),
    row("b", { labels: ["notas"], updatedAt: "2026-12-05T12:00:00.000Z", subject: "Zebra" }),
    row("c", { labels: ["stack", "notas"], updatedAt: "2026-12-01T12:00:00.000Z" }),
  ];
  it("splits drafts from published by tab", () => {
    expect(filterDrafts(items, { ...all, tab: "rascunhos" }).map((p) => p.id)).toEqual(["b", "c"]);
    expect(filterDrafts(items, { ...all, tab: "publicados" }).map((p) => p.id)).toEqual(["a"]);
  });
  it("keeps a post that has any of the chosen themes", () => {
    expect(filterDrafts(items, { ...all, themes: ["stack"] }).map((p) => p.id)).toEqual(["a", "c"]);
  });
  it("searches subject, slug and labels, ignoring case", () => {
    expect(filterDrafts(items, { ...all, query: " ZEB " }).map((p) => p.id)).toEqual(["b"]);
    expect(filterDrafts(items, { ...all, query: "notas" }).map((p) => p.id)).toEqual(["b", "c"]);
  });
  it("orders by recency, age or title, without changing the input", () => {
    const before = items.map((p) => p.id);
    expect(filterDrafts(items, all).map((p) => p.id)).toEqual(["b", "a", "c"]);
    expect(filterDrafts(items, { ...all, order: "antigos" }).map((p) => p.id)).toEqual(["c", "a", "b"]);
    expect(filterDrafts(items, { ...all, order: "titulo" }).map((p) => p.id)).toEqual(["a", "c", "b"]);
    expect(items.map((p) => p.id)).toEqual(before);
  });
  it("applies the period, both ends inclusive", () => {
    expect(filterDrafts(items, { ...all, de: "2026-12-03", ate: "2026-12-05" }).map((p) => p.id)).toEqual(["b", "a"]);
  });
});
