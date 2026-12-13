import { describe, expect, it } from "vite-plus/test";

import { ago, groupArchive, monthsBetween } from "./archive";

const post = (slug: string, date: string) => ({ slug, subject: slug, date, labels: [], preview: "" });

describe("groupArchive", () => {
  it("groups by year and month, newest first, and counts", () => {
    const years = groupArchive([
      post("a", "2024-08-30"),
      post("b", "2026-12-10"),
      post("c", "2024-12-20"),
      post("d", "2024-12-28"),
      post("e", "2026-12-01"),
    ]);
    expect(years.map((y) => [y.year, y.count])).toEqual([[2026, 2], [2024, 3]]);
    expect(years[1]!.months.map((m) => [m.key, m.posts.map((p) => p.slug)])).toEqual([
      ["2024-12", ["d", "c"]],
      ["2024-08", ["a"]],
    ]);
    expect(years[0]!.months[0]!.posts.map((p) => p.slug)).toEqual(["b", "e"]);
  });

  it("leaves out a post with no real date and is empty without posts", () => {
    expect(groupArchive([post("x", ""), post("y", "sem data"), post("z", "2024-13-01")])).toEqual([]);
    expect(groupArchive([])).toEqual([]);
  });
});

describe("quiet stretches and how long ago", () => {
  it("counts the months with no post between two months that have one, across years", () => {
    const years = groupArchive([post("a", "2024-08-30"), post("c", "2024-12-20"), post("b", "2026-12-10")]);
    const months = years.flatMap((y) => y.months);
    expect(months.map((m) => [m.key, m.quiet])).toEqual([
      ["2026-12", 0],
      ["2024-12", 23],
      ["2024-08", 3],
    ]);
  });

  it("has no quiet stretch between neighbouring months", () => {
    const months = groupArchive([post("a", "2026-11-01"), post("b", "2026-12-01")]).flatMap((y) => y.months);
    expect(months.map((m) => m.quiet)).toEqual([0, 0]);
  });

  it("says how long ago a month was", () => {
    expect(monthsBetween("2024-08", "2026-12")).toBe(28);
    expect(ago("2026-12", "2026-12")).toBe("este mês");
    expect(ago("2026-11", "2026-12")).toBe("há 1 mês");
    expect(ago("2026-04", "2026-12")).toBe("há 8 meses");
    expect(ago("2025-12", "2026-12")).toBe("há 1 ano");
    expect(ago("2024-08", "2026-12")).toBe("há 2 anos e 4 meses");
    expect(ago("2024-12", "2026-12")).toBe("há 2 anos");
  });
});
