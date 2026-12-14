import { describe, expect, it } from "vite-plus/test";

import { easter, festiveFor } from "./festivities";

const on = (y: number, m: number, d: number) => festiveFor(new Date(y, m - 1, d, 15));

describe("easter", () => {
  it("matches known Easter Sundays", () => {
    expect(easter(2025)).toEqual(new Date(2025, 3, 20));
    expect(easter(2026)).toEqual(new Date(2026, 3, 5));
    expect(easter(2027)).toEqual(new Date(2027, 2, 28));
  });
});

describe("festiveFor", () => {
  it("runs Natal from 1 to 26 December and Ano Novo from 27 December to 2 January", () => {
    expect(on(2026, 12, 1)).toBe("natal");
    expect(on(2026, 12, 26)).toBe("natal");
    expect(on(2026, 12, 27)).toBe("ano-novo");
    expect(on(2027, 1, 2)).toBe("ano-novo");
    expect(on(2027, 1, 3)).toBeNull();
    expect(on(2026, 11, 30)).toBeNull();
  });

  it("follows Easter for Carnaval: Friday before to Ash Wednesday", () => {
    // 2026: Shrove Tuesday is 17 Feb; Friday 13 Feb to Wednesday 18 Feb.
    expect(on(2026, 2, 12)).toBeNull();
    expect(on(2026, 2, 13)).toBe("carnaval");
    expect(on(2026, 2, 17)).toBe("carnaval");
    expect(on(2026, 2, 18)).toBe("carnaval");
    expect(on(2026, 2, 19)).toBeNull();
    // 2025: Shrove Tuesday is 4 March.
    expect(on(2025, 3, 4)).toBe("carnaval");
    expect(on(2025, 2, 28)).toBe("carnaval");
  });

  it("marks Namorados, Festa junina, Halloween and leaves other days plain", () => {
    expect(on(2026, 6, 5)).toBe("namorados");
    expect(on(2026, 6, 12)).toBe("namorados");
    expect(on(2026, 6, 13)).toBe("junina");
    expect(on(2026, 6, 24)).toBe("junina");
    expect(on(2026, 7, 1)).toBe("junina");
    expect(on(2026, 7, 2)).toBeNull();
    expect(on(2026, 10, 24)).toBe("halloween");
    expect(on(2026, 11, 1)).toBe("halloween");
    expect(on(2026, 11, 2)).toBeNull();
    expect(on(2026, 9, 10)).toBeNull();
  });
});
