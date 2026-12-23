/** Makes boards that can be solved without guessing. generator.ts makes the random boards of the sandbox. */
import { getRegionCells, isConnected, shuffle, weightedRandom } from "@game-center/puzzle-core";
import type { RngFn } from "@game-center/puzzle-core/types";
import { emptyMarks, findSolutions, type KingsLevelPuzzle } from "./reason";

/** Solutions to look at while moving borders: enough to see which move helps, few enough to be fast. */
const LOOK_AT = 60;
const MAX_MOVES = 400;

/** Places the kings, grows a region around each, then moves borders until no other solution is left. */
export function makeRegions(size: number, rng: RngFn): KingsLevelPuzzle | null {
  const index = Array.from({ length: size }, (_, i) => i);
  let kings = shuffle([...index], rng);
  while (kings.some((c, r) => r > 0 && Math.abs(c - kings[r - 1]) <= 1)) kings = shuffle([...index], rng);

  const regions = index.map((r) => index.map((c) => (kings[r] === c ? r : -1)));
  const puzzle = { size, regions };
  const around = (r: number, c: number): number[] =>
    [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].flatMap(([a, b]) => regions[a]?.[b] ?? []);

  const appetite = index.map(() => 0.2 + rng());
  for (let left = size * (size - 1); left > 0; left--) {
    const options = index.flatMap((r) =>
      index.flatMap((c) => (regions[r][c] < 0 ? around(r, c).filter((id) => id >= 0).map((id) => ({ r, c, id })) : [])),
    );
    const { r, c, id } = options[weightedRandom(options.map((option) => appetite[option.id]), rng)];
    regions[r][c] = id;
  }

  const solutions = () => findSolutions(puzzle, emptyMarks(size), LOOK_AT);
  for (let move = 0; move < MAX_MOVES; move++) {
    const found = solutions();
    if (found.length === 1) return puzzle;
    // Give a cell of another solution to the region next to it, so that two of its kings share a region.
    const others = found.filter((columns) => columns.some((c, r) => c !== kings[r]));
    const other = others[Math.floor(rng() * others.length)];
    let best: { r: number; c: number; id: number } | null = null;
    let fewest = found.length + 1;
    other.forEach((c, r) => {
      if (c === kings[r]) return;
      const old = regions[r][c];
      for (const id of new Set(around(r, c))) {
        if (id === old) continue;
        regions[r][c] = id;
        if (isConnected(getRegionCells(regions, old), regions)) {
          const count = solutions().length;
          if (count < fewest || (count === fewest && rng() < 0.5)) {
            fewest = count;
            best = { r, c, id };
          }
        }
      }
      regions[r][c] = old;
    });
    if (!best) return null;
    const { r, c, id } = best as { r: number; c: number; id: number };
    regions[r][c] = id;
  }
  return null;
}
