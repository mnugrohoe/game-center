/**
 * Makes boards: a random line through every cell, then numbers and walls until a person can find that line
 * without guessing, then every number and wall that is not needed for that is taken away again.
 */
import { shuffle } from "@game-center/puzzle-core";
import { linkOf, neighbours, solveByThinking, type TrailLevelPuzzle } from "./reason";

/** numbers: no walls. walls: only the first and last number. */
export type Mode = "numbers" | "walls" | "both";

/** A random line through every cell: the "backbite" move on a snake path, many times. */
export function randomPath(width: number, height: number, rng: () => number): number[] {
  const path = Array.from({ length: width * height }, (_, i) => {
    const row = Math.floor(i / width);
    return row * width + (row % 2 === 0 ? i % width : width - 1 - (i % width));
  });
  const open = neighbours({ width, height, numbers: [], walls: [] });
  for (let i = 0; i < width * height * 10; i++) {
    if (rng() < 0.5) path.reverse();
    // Bite a neighbour of the first cell further along, and turn the part before it around.
    const bites = open[path[0]].map((cell) => path.indexOf(cell)).filter((at) => at > 1);
    if (bites.length > 0) {
      const at = bites[Math.floor(rng() * bites.length)];
      path.splice(0, at, ...path.slice(0, at).reverse());
    }
  }
  return path;
}

export function makeBoard(width: number, height: number, mode: Mode, rng: () => number): TrailLevelPuzzle | null {
  const path = randomPath(width, height, rng);
  const onPath = new Set(path.slice(1).map((cell, i) => linkOf(cell, path[i])));
  const spare = neighbours({ width, height, numbers: [], walls: [] }).flatMap((to, cell) =>
    to.filter((other) => other > cell && !onPath.has(linkOf(cell, other))).map((other): [number, number] => [cell, other]),
  );
  const marks = new Set([0, path.length - 1]);
  const walls = new Set<[number, number]>();
  const puzzle = (): TrailLevelPuzzle => ({
    width,
    height,
    numbers: [...marks].sort((a, b) => a - b).map((i) => path[i]),
    walls: [...walls],
  });
  const pick = <T,>(list: T[]): T => list[Math.floor(rng() * list.length)];

  for (let guard = 0; guard < 4 * path.length; guard++) {
    const { links, done } = solveByThinking(puzzle());
    if (done) break;
    // Help where the line is still unknown.
    const known = new Set(links);
    const unsure = new Set(path.filter((cell, i) => [path[i - 1], path[i + 1]].some((to) => to !== undefined && !known.has(linkOf(cell, to)))));
    const freeWalls = spare.filter((wall) => !walls.has(wall) && wall.some((cell) => unsure.has(cell)));
    const freeMarks = path.map((_, i) => i).filter((i) => !marks.has(i) && unsure.has(path[i]));
    const wall = mode !== "numbers" && freeWalls.length > 0 && (mode === "walls" || rng() < 0.6);
    if (wall) walls.add(pick(freeWalls));
    else if (mode !== "walls" && freeMarks.length > 0) marks.add(pick(freeMarks));
    else return null;
  }
  if (!solveByThinking(puzzle()).done) return null;

  const extras: (number | [number, number])[] = [...[...marks].filter((i) => i > 0 && i < path.length - 1), ...walls];
  shuffle(extras, rng);
  for (const extra of extras) {
    if (typeof extra === "number") {
      marks.delete(extra);
      if (!solveByThinking(puzzle()).done) marks.add(extra);
    } else {
      walls.delete(extra);
      if (!solveByThinking(puzzle()).done) walls.add(extra);
    }
  }
  return puzzle();
}
