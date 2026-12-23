/** Cell coordinates, keys and walls. Pure code shared by game logic and the grid UI. */

/** A grid cell coordinate where `x` = column index and `y` = row index. */
export type CellCoord = { x: number; y: number };

/** Stable string key for a `CellCoord`, formatted as `"x-y"`. */
export type CellKey = `${number}-${number}`;

/**
 * Identifies a gap (gutter) between two adjacent cells.
 *
 * - `edge: "v"` — vertical gap to the **right** of cell `(x, y)`
 * - `edge: "h"` — horizontal gap **below** cell `(x, y)`
 */
export type GapCoord = { x: number; y: number; edge: "h" | "v" };

/**
 * A wall blocking movement between two **adjacent** cells. Swap paths can
 * never cross a wall — extension stops at the cell just before it, the
 * same way it stops when blocked by another path.
 *
 * `(r1, c1)` and `(r2, c2)` must be 4-directionally adjacent (Manhattan
 * distance of exactly 1). Order doesn't matter — `{r1:0,c1:0,r2:0,c2:1}`
 * and `{r1:0,c1:1,r2:0,c2:0}` describe the same wall.
 *
 * @example
 * ```ts
 * // Wall between cell (2,3) and the cell directly below it, (2,4).
 * const wall: Wall = { r1: 2, c1: 3, r2: 2, c2: 4 };
 * ```
 */
export type Wall = {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
};

/**
 * Converts a cell coordinate into a unique grid key.
 *
 * @param coord Cell coordinate
 * @returns Grid key in format `"x-y"`
 */
export const cellKey = (coord: CellCoord): CellKey => `${coord.x}-${coord.y}`;

/**
 * Converts a grid key into coordinates.
 *
 * @param key Grid key in format `"x-y"`
 * @returns Parsed coordinate
 */
export function keyToCoord(key: CellKey): CellCoord {
  const [x, y] = key.split("-").map(Number);
  return { x, y };
}

/**
 * Builds a grid key directly from row/column numbers without needing to
 * construct a `CellCoord` object first. Equivalent to `cellKey({ x, y })`.
 *
 * @param x Column index
 * @param y Row index
 * @returns Grid key in format `"x-y"`
 */
export function coordToKey(x: number, y: number): CellKey {
  return `${x}-${y}`;
}
