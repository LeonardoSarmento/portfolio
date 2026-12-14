import { describe, expect, it } from "vite-plus/test";

import { bestWeekday, change, clip, lcpBand, shares, shortDay, weekdayProfile } from "./analytics-charts";

describe("weekdayProfile", () => {
  // 2026-12-07 is a Monday.
  const series = [
    { day: "2026-12-07", views: 10, visitors: 4 },
    { day: "2026-12-08", views: 0, visitors: 0 },
    { day: "2026-12-14", views: 20, visitors: 6 },
    { day: "2026-12-15", views: 4, visitors: 2 },
  ];
  it("averages the same weekday across weeks, Monday first", () => {
    const profile = weekdayProfile(series, "pt-BR");
    expect(profile.map((p) => [p.weekday, p.views, p.visitors, p.days])).toEqual([
      [0, 15, 5, 2],
      [1, 2, 1, 2],
    ]);
    expect(profile[0]?.label).toBe("seg");
  });
  it("names the best weekday, or none when nothing was seen", () => {
    expect(bestWeekday(weekdayProfile(series, "pt-BR"))?.weekday).toBe(0);
    expect(bestWeekday(weekdayProfile([{ day: "2026-12-07", views: 0, visitors: 0 }], "pt-BR"))).toBeNull();
  });
});

describe("shares", () => {
  it("gives each item its part of the total", () => {
    expect(shares([{ count: 3 }, { count: 1 }]).map((s) => s.share)).toEqual([0.75, 0.25]);
  });
  it("is zero, not NaN, when the total is zero", () => {
    expect(shares([{ count: 0 }]).map((s) => s.share)).toEqual([0]);
  });
});

describe("lcpBand", () => {
  it("uses the web's thresholds, ends included in the better band", () => {
    expect([1000, 2500, 2501, 4000, 4001].map(lcpBand)).toEqual(["good", "good", "needs", "needs", "poor"]);
  });
});

describe("small helpers", () => {
  it("shortDay, clip and change", () => {
    expect(shortDay("2026-12-13")).toBe("13/12");
    expect(clip("curto", 10)).toBe("curto");
    expect(clip("um texto bem comprido", 10)).toBe("um texto…");
    expect(change(150, 100)).toBe(50);
    expect(change(5, 0)).toBeNull();
    expect(change(null, 3)).toBeNull();
  });
});

describe("chartFormats", () => {
  it("follows the language of the page", async () => {
    const { chartFormats } = await import("./analytics-charts");
    expect(chartFormats("pt-BR").seconds(2700)).toBe("2,7 s");
    expect(chartFormats("en-US").seconds(2700)).toBe("2.7 s");
    expect(chartFormats("pt-BR").n(1234)).toBe("1.234");
    expect(chartFormats("en-US").n(1234)).toBe("1,234");
    expect(chartFormats("pt-BR").day("2026-12-13")).toBe("13/12");
    expect(chartFormats("en-US").day("2026-12-13")).toBe("12/13");
    expect(chartFormats("en-US")).toBe(chartFormats("en-US"));
  });
});
