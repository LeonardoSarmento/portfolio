import { describe, expect, it } from "vite-plus/test";

import { clampCrop, coverScale, sourceRect, zoomTo } from "./crop";

const photo = { width: 768, height: 1024 };
const VIEW = 300;

describe("portrait crop", () => {
  it("covers the window with the short side of the picture", () => {
    expect(coverScale(photo, VIEW)).toBeCloseTo(300 / 768);
  });

  it("at zoom 1 shows a square as wide as the picture, centred", () => {
    const rect = sourceRect({ zoom: 1, x: 0, y: 0 }, photo, VIEW);
    expect(rect.side).toBeCloseTo(768);
    expect(rect.sx).toBeCloseTo(0);
    expect(rect.sy).toBeCloseTo((1024 - 768) / 2);
  });

  it("never lets the window leave the picture", () => {
    const far = clampCrop({ zoom: 1, x: 500, y: -900 }, photo, VIEW);
    expect(far.x).toBe(0);
    const rect = sourceRect(far, photo, VIEW);
    expect(rect.sy).toBeGreaterThanOrEqual(-0.001);
    expect(rect.sy + rect.side).toBeLessThanOrEqual(1024.001);
  });

  it("limits the zoom between 1 and the maximum", () => {
    expect(clampCrop({ zoom: 0.2, x: 0, y: 0 }, photo, VIEW).zoom).toBe(1);
    expect(clampCrop({ zoom: 99, x: 0, y: 0 }, photo, VIEW).zoom).toBe(4);
  });

  it("keeps the centre of the window on the same point when zooming", () => {
    const before = { zoom: 1, x: 0, y: -40 };
    const centre = (c: typeof before) => {
      const r = sourceRect(c, photo, VIEW);
      return [r.sx + r.side / 2, r.sy + r.side / 2];
    };
    const after = zoomTo(before, 2, photo, VIEW);
    expect(centre(after)[0]).toBeCloseTo(centre(before)[0], 0);
    expect(centre(after)[1]).toBeCloseTo(centre(before)[1], 0);
  });
});
