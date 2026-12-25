/** Makes boards: one tree through all pipes, then every piece turned at random. */
import { shuffle } from "@game-center/puzzle-core";
import { BENDS_DOWN, BENDS_UP, CROSS, SIDES, beside, channels, complete, opposite, pipeOf, turnsOf, type PipesPuzzle } from "./pipes";
import { solveByThinking } from "./reason";

/** What only the sandbox can ask for. */
export interface Extras {
  wrap?: boolean;
  bridges?: number;
  /** Bridges of two bends, which can be turned, instead of two straight pipes. */
  bends?: boolean;
}

/** A tree over all pipes in which no piece but a bridge has four openings: a cross would be solved from the start. */
export function makeTree(width: number, height: number, rng: () => number, { wrap, bridges = 0, bends }: Extras = {}): number[] | null {
  const shape: PipesPuzzle = { width, height, source: 0, pieces: [], wrap };
  const masks = new Array<number>(width * height).fill(0);
  const source = sourceOf(width, height);
  // a bridge needs a pipe on all four sides
  const room = masks.flatMap((_, cell) => (cell !== source && SIDES.every((side) => beside(shape, cell, side) >= 0) ? [cell] : []));
  const over = new Set(shuffle(room, rng).slice(0, bridges));
  if (over.size < bridges) return null;
  for (const cell of over) masks[cell] = !bends ? CROSS : rng() < 0.5 ? BENDS_UP : BENDS_DOWN;

  const group = new Array<number>(width * height * 2).fill(0).map((_, node) => node);
  const root = (node: number): number => (group[node] === node ? node : (group[node] = root(group[node])));
  const pipe = (cell: number, side: number) => pipeOf(cell, over.has(cell) ? channels(masks[cell]).findIndex((open) => open & side) : 0);
  let left = masks.length + over.size - 1;
  const join = (a: number, b: number) => {
    if (root(a) === root(b)) return false;
    group[root(a)] = root(b);
    left--;
    return true;
  };
  const edges = masks.flatMap((_, cell) =>
    SIDES.slice(1, 3).flatMap((side) => (beside(shape, cell, side) < 0 ? [] : [{ cell, side, next: beside(shape, cell, side) }])),
  );
  // every side of a bridge is joined, so those links come first; a loop among them spoils the board
  const bridged = edges.filter(({ cell, next }) => over.has(cell) || over.has(next));
  for (const { cell, side, next } of bridged) {
    if (!join(pipe(cell, side), pipe(next, opposite(side)))) return null;
    if (!over.has(cell)) masks[cell] |= side;
    if (!over.has(next)) masks[next] |= opposite(side);
  }
  if (masks.some((mask, cell) => !over.has(cell) && SIDES.filter((side) => mask & side).length > 3)) return null;
  for (const { cell, side, next } of shuffle(edges, rng)) {
    if (over.has(cell) || over.has(next)) continue;
    const full = [masks[cell], masks[next]].some((mask) => SIDES.filter((s) => mask & s).length === 3);
    if (full || !join(pipe(cell, side), pipe(next, opposite(side)))) continue;
    masks[cell] |= side;
    masks[next] |= opposite(side);
  }
  return left === 0 ? masks : null;
}

const sourceOf = (width: number, height: number) => Math.floor(height / 2) * width + Math.floor(width / 2);

/** A board that can be finished without guessing, or null: then try the next seed. */
export function makeBoard(width: number, height: number, rng: () => number, extras: Extras = {}): PipesPuzzle | null {
  const tree = makeTree(width, height, rng, extras);
  if (!tree) return null;
  const pieces = tree.map((mask) => {
    const ways = turnsOf(mask);
    return ways[Math.floor(rng() * ways.length)];
  });
  const puzzle = { width, height, source: sourceOf(width, height), pieces, ...(extras.wrap && { wrap: true }) };
  const turned = pieces.filter((mask, cell) => mask !== tree[cell]).length;
  if (turned < pieces.length / 2 || complete(puzzle, pieces)) return null;
  return solveByThinking(puzzle).done ? puzzle : null;
}
