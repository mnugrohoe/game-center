/**
 * Where the levels stand on a map. Every game has a shape of its own. Positions are pure: x in percent from the left,
 * `up` in pixels from the bottom.
 */
import type { Level } from "@game-center/puzzle-core/game";

export type MapLayout = "winding" | "tower" | "rows" | "stairs" | "cards" | "arcs" | "blocks" | "pipes";

export interface Point {
  x: number;
  up: number;
}

const BOTTOM = 100;
/** Extra room for the name of the next chapter. */
const CHAPTER_GAP = 64;
export const MAP_TOP = 170;

interface Shape {
  /** Where the i-th level of a chapter stands: across, and how far above the first one of its chapter. */
  at: (i: number) => Point;
  /** How the path runs between two levels; a tower and hands of cards need none. */
  path: "curve" | "line" | "step" | "none";
  /** Levels that stand together in a frame of their own. */
  group?: number;
}

const STAIRS = [23, 41, 59, 77, 59, 41];
const TRIPLE = [22, 50, 78];
const RUNS = [22, 22, 50, 50, 78, 78, 50, 50];

const SHAPES: Record<MapLayout, Shape> = {
  // A trail that swings from side to side.
  winding: { at: (i) => ({ x: 50 + 30 * Math.sin(i * 0.85), up: i * 92 }), path: "curve" },
  // Floor on floor, straight up.
  tower: { at: (i) => ({ x: 50, up: i * 92 }), path: "none" },
  // Plots in rows of three, one row left to right and the next one back.
  rows: {
    at: (i) => {
      const row = Math.floor(i / 3);
      return { x: TRIPLE[row % 2 ? 2 - (i % 3) : i % 3], up: row * 100 };
    },
    path: "line",
  },
  // Castle stairs, up to one side and back.
  stairs: { at: (i) => ({ x: STAIRS[i % STAIRS.length], up: i * 86 }), path: "step" },
  // Hands of three cards, the middle one held higher.
  cards: { at: (i) => ({ x: TRIPLE[i % 3], up: Math.floor(i / 3) * 128 + (i % 3 === 1 ? 26 : 0) }), path: "none" },
  // Wide orbits: once around for every eight levels.
  arcs: { at: (i) => ({ x: 50 - 32 * Math.cos((i * Math.PI) / 4), up: i * 88 }), path: "curve" },
  // Pipes: straight up, then square across.
  pipes: { at: (i) => ({ x: RUNS[i % RUNS.length], up: i * 88 }), path: "step" },
  // Blocks of nine, as in a Sudoku: three rows, snaking through the block.
  blocks: {
    at: (i) => {
      const row = Math.floor((i % 9) / 3);
      return { x: [26, 50, 74][row % 2 ? 2 - (i % 3) : i % 3], up: Math.floor(i / 9) * 304 + row * 86 };
    },
    path: "line",
    group: 9,
  },
};

export function layoutOf(layout: MapLayout, levels: readonly Pick<Level<unknown>, "chapter">[]) {
  const { at, path, group } = SHAPES[layout];
  const points: Point[] = [];
  /** From and to, in pixels from the bottom. */
  const frames: [number, number][] = [];
  let base = BOTTOM;
  let top = 0;
  let first = 0;
  levels.forEach(({ chapter }, i) => {
    if (i > 0 && chapter !== levels[i - 1].chapter) {
      base = top + 92 + CHAPTER_GAP;
      first = i;
    }
    const { x, up } = at(i - first);
    points.push({ x, up: base + up });
    if (group && (i - first) % group === 0) frames.push([base + up, base + up]);
    else if (group) frames[frames.length - 1][1] = base + up;
    top = Math.max(top, base + up);
  });
  return { points, path, frames, height: MAP_TOP + top };
}

/** The path through all levels, in a box 100 wide and `height` high. */
export function pathOf(points: readonly Point[], height: number, kind: Shape["path"]): string {
  if (kind === "none") return "";
  return points.reduce((d, { x, up }, i) => {
    const y = height - up;
    if (i === 0) return `M ${x} ${y}`;
    const from = points[i - 1];
    const fromY = height - from.up;
    if (kind === "line") return `${d} L ${x} ${y}`;
    if (kind === "step") return `${d} V ${y} H ${x}`;
    const half = (fromY - y) / 2;
    return `${d} C ${from.x} ${fromY - half}, ${x} ${y + half}, ${x} ${y}`;
  }, "");
}
