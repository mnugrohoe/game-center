import { describe, expect, it } from "vitest";
import { layoutOf, pathOf, type MapLayout } from "./layout";

const WIDTH = 360; // the narrowest phone we draw for
const NODE = 64;
const TALL = 84; // a node with its stars under it
const levels = [20, 14, 22].flatMap((count, i) => Array.from({ length: count }, () => ({ chapter: i + 1 })));

describe.each(["winding", "tower", "rows", "stairs", "cards", "arcs", "blocks", "pipes"] as MapLayout[])("%s map", (layout) => {
  const { points, height, path } = layoutOf(layout, levels);

  it("keeps every level on the screen and none on another", () => {
    points.forEach((a, i) => {
      expect((a.x / 100) * WIDTH - NODE / 2).toBeGreaterThanOrEqual(8);
      expect((a.x / 100) * WIDTH + NODE / 2).toBeLessThanOrEqual(WIDTH - 8);
      for (const b of points.slice(i + 1)) {
        expect(Math.abs(a.x - b.x) * (WIDTH / 100) >= NODE || Math.abs(a.up - b.up) >= TALL).toBe(true);
      }
    });
  });

  it("leaves room for the name of a chapter, and goes up from there", () => {
    for (const first of [20, 34]) {
      const below = Math.max(...points.slice(0, first).map((p) => p.up));
      expect(points[first].up - below).toBeGreaterThanOrEqual(150);
    }
    expect(height).toBeGreaterThan(Math.max(...points.map((p) => p.up)));
    expect(pathOf(points, height, path).startsWith("M") || path === "none").toBe(true);
  });
});
