/** Makes puzzles: a full board first, then the extra rules, then digits are taken away while one answer stays. */
import { shuffle } from "@game-center/puzzle-core";
import type { RngFn } from "@game-center/puzzle-core/types";
import { bit, candidatesOf, count, digitsOf, shapeOf, sumSets, type Cage, type Shape, type Spec } from "./grid";
import type { SudokuLevelPuzzle } from "./reason";

/** The digits an extra rule still allows in an empty cell. */
function allowedBy(shape: Shape, board: readonly number[]): (cell: number) => number {
  const { size, cages, thermos } = shape;
  const full = (1 << size) - 1;
  const cageAt = new Map(cages.flatMap((cage) => cage.cells.map((cell) => [cell, cage] as const)));
  const thermosAt = new Map<number, number[][]>();
  for (const thermo of thermos) for (const cell of thermo) thermosAt.set(cell, [...(thermosAt.get(cell) ?? []), thermo]);
  return (cell) => {
    let mask = full;
    const cage = cageAt.get(cell);
    if (cage) {
      let rest = cage.sum;
      let used = 0;
      let open = 0;
      for (const other of cage.cells) {
        if (board[other]) {
          rest -= board[other];
          used |= bit(board[other]);
        } else open++;
      }
      let sets = 0;
      for (const set of sumSets(size, open, rest)) if (!(set & used)) sets |= set;
      mask &= sets;
    }
    for (const thermo of thermosAt.get(cell) ?? []) {
      const at = thermo.indexOf(cell);
      let low = at + 1;
      let high = size - (thermo.length - 1 - at);
      thermo.forEach((other, i) => {
        if (!board[other]) return;
        if (i < at) low = Math.max(low, board[other] + at - i);
        if (i > at) high = Math.min(high, board[other] - (i - at));
      });
      for (let d = 1; d <= size; d++) if (d < low || d > high) mask &= ~bit(d);
    }
    return mask;
  };
}

/**
 * Up to `limit` answers. `rng` mixes the order of the digits, for a new full board. A search that runs past
 * `budget` steps gives up and returns null.
 */
export function search(spec: Spec, values: readonly number[], limit: number, rng?: RngFn, budget = Infinity): number[][] | null {
  const shape = shapeOf(spec);
  const board = [...values];
  // Digits that already break a rule have no answer.
  if (board.some((v, i) => v && shape.peers[i].some((peer) => board[peer] === v))) return [];
  const cand = candidatesOf(shape, board);
  const extra = shape.cages.length + shape.thermos.length > 0 ? allowedBy(shape, board) : null;
  const answers: number[][] = [];
  let steps = 0;
  const walk = (): void => {
    if (++steps > budget) return;
    let best = -1;
    let fewest = shape.size + 1;
    let options = 0;
    for (let i = 0; i < board.length; i++) {
      if (board[i]) continue;
      const mask = extra ? cand[i] & extra(i) : cand[i];
      const n = count(mask);
      if (n < fewest) [best, fewest, options] = [i, n, mask];
      if (n <= 1) break;
    }
    if (best < 0) return void answers.push([...board]);
    const digits = rng ? shuffle(digitsOf(options), rng) : digitsOf(options);
    for (const digit of digits) {
      const changed = shape.peers[best].filter((peer) => !board[peer] && cand[peer] & bit(digit));
      board[best] = digit;
      for (const peer of changed) cand[peer] &= ~bit(digit);
      walk();
      board[best] = 0;
      for (const peer of changed) cand[peer] |= bit(digit);
      if (answers.length >= limit || steps > budget) return;
    }
  };
  walk();
  return steps > budget && answers.length < limit ? null : answers;
}

export const findAnswers = (spec: Spec, values: readonly number[], limit: number): number[][] =>
  search(spec, values, limit)!;

const sideBySide = (size: number, cell: number): number[] => {
  const r = Math.floor(cell / size);
  const c = cell % size;
  return [
    ...(r > 0 ? [cell - size] : []),
    ...(r < size - 1 ? [cell + size] : []),
    ...(c > 0 ? [cell - 1] : []),
    ...(c < size - 1 ? [cell + 1] : []),
  ];
};

const connected = (size: number, regions: readonly number[], region: number): boolean => {
  const cells = regions.flatMap((r, cell) => (r === region ? [cell] : []));
  const seen = new Set([cells[0]]);
  for (const cell of seen) for (const next of sideBySide(size, cell)) if (regions[next] === region) seen.add(next);
  return seen.size === cells.length;
};

/** Jigsaw regions: neighbours trade cells, starting from the boxes, and every region stays in one piece. */
export function makeRegions(size: Spec["size"], rng: RngFn, trades = size * size): number[] {
  const regions = [...shapeOf(size).boxOf];
  const any = <T>(items: readonly T[]): T => items[Math.floor(rng() * items.length)];
  for (let done = 0, tries = 0; done < trades && tries < trades * 60; tries++) {
    const a = Math.floor(rng() * regions.length);
    const next = any(sideBySide(size, a));
    const [one, two] = [regions[a], regions[next]];
    if (one === two) continue;
    const back = regions.flatMap((r, cell) =>
      r === two && sideBySide(size, cell).some((other) => other !== a && regions[other] === one) ? [cell] : [],
    );
    if (back.length === 0) continue;
    const b = any(back);
    [regions[a], regions[b]] = [two, one];
    if (connected(size, regions, one) && connected(size, regions, two)) done++;
    else [regions[a], regions[b]] = [one, two];
  }
  return regions;
}

/**
 * Cages over the whole board, each of at least 2 cells with different digits: a cage of one cell would give its digit
 * away. A cell left alone joins a cage beside it. Null when none can take it.
 */
export function makeCages(size: number, answer: readonly number[], most: number, rng: RngFn): Cage[] | null {
  const taken = new Set<number>();
  const cages: Cage[] = [];
  for (const start of shuffle(answer.map((_, cell) => cell), rng)) {
    if (taken.has(start)) continue;
    const cells = [start];
    taken.add(start);
    const want = 2 + Math.floor(rng() * (most - 1));
    while (cells.length < want) {
      const next = cells
        .flatMap((cell) => sideBySide(size, cell))
        .filter((cell) => !taken.has(cell) && !cells.some((other) => answer[other] === answer[cell]));
      if (next.length === 0) break;
      const cell = next[Math.floor(rng() * next.length)];
      cells.push(cell);
      taken.add(cell);
    }
    cages.push({ sum: 0, cells });
  }
  for (const lone of cages.filter((cage) => cage.cells.length === 1)) {
    const [cell] = lone.cells;
    // It may have gained a cell from another lone one.
    if (lone.cells.length > 1) continue;
    const beside = sideBySide(size, cell);
    const host = cages
      .filter((cage) => cage !== lone && cage.cells.some((other) => beside.includes(other)) && !cage.cells.some((other) => answer[other] === answer[cell]))
      .sort((a, b) => a.cells.length - b.cells.length)[0];
    if (!host) return null;
    host.cells.push(cell);
    lone.cells = [];
  }
  return cages
    .filter((cage) => cage.cells.length > 0)
    .map(({ cells }) => ({ sum: cells.reduce((total, cell) => total + answer[cell], 0), cells: cells.sort((a, b) => a - b) }))
    .sort((a, b) => a.cells[0] - b.cells[0]);
}

/** Thermometers of 3 cells or more along rising digits, side by side or corner to corner. None cross. */
export function makeThermos(size: number, answer: readonly number[], wanted: number, rng: RngFn): number[][] {
  const taken = new Set<number>();
  const thermos: number[][] = [];
  const around = (cell: number) =>
    answer.flatMap((_, other) =>
      other !== cell && Math.abs(Math.floor(other / size) - Math.floor(cell / size)) <= 1 && Math.abs((other % size) - (cell % size)) <= 1
        ? [other]
        : [],
    );
  /** The steps taken, even by a line that was dropped, so that no two cross inside a 2×2. */
  const steps = new Set<string>();
  const stepKey = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
  const crosses = (a: number, b: number) => {
    const [ar, ac, br, bc] = [Math.floor(a / size), a % size, Math.floor(b / size), b % size];
    return ar !== br && ac !== bc && steps.has(stepKey(ar * size + bc, br * size + ac));
  };
  for (const start of shuffle(answer.map((_, cell) => cell), rng)) {
    if (thermos.length >= wanted) break;
    if (taken.has(start) || answer[start] > size / 2) continue;
    const thermo = [start];
    for (;;) {
      const last = thermo[thermo.length - 1];
      const next = around(last).filter((cell) => !taken.has(cell) && !thermo.includes(cell) && answer[cell] > answer[last] && !crosses(last, cell));
      if (next.length === 0 || thermo.length >= size - 1) break;
      // Mostly a small step up, so that the line can go on.
      next.sort((a, b) => answer[a] - answer[b]);
      const cell = next[Math.floor(rng() * rng() * next.length)];
      steps.add(stepKey(last, cell));
      thermo.push(cell);
    }
    if (thermo.length < 3) continue;
    thermo.forEach((cell) => taken.add(cell));
    thermos.push(thermo);
  }
  return thermos;
}

/** What a new puzzle should be. */
export interface Wanted {
  size: Spec["size"];
  jigsaw?: boolean;
  diagonal?: boolean;
  thermo?: boolean;
  killer?: boolean;
  /** At least this many digits stay. */
  givens: number;
}

/** More steps than this to prove one answer, and a digit stays where it is. */
const BUDGET = 4000;

/**
 * A puzzle with one answer. Without cages, digits leave in pairs that mirror each other through the middle, as in a
 * printed puzzle. Null when this try found no full board or the rules alone do not give one answer.
 */
export function makeSudoku(wanted: Wanted, rng: RngFn): SudokuLevelPuzzle | null {
  const { size, jigsaw, diagonal, thermo, killer, givens } = wanted;
  const spec: Spec = { size, ...(jigsaw && { regions: makeRegions(size, rng) }), ...(diagonal && { diagonal }) };
  const full = search(spec, Array(size * size).fill(0), 1, rng, BUDGET)?.[0];
  if (!full) return null;
  if (thermo) spec.thermos = makeThermos(size, full, size === 9 ? 7 : size === 6 ? 4 : 2, rng);
  if (killer) {
    const cages = makeCages(size, full, size === 9 ? 4 : 3, rng);
    if (!cages) return null;
    spec.cages = cages;
  }
  // The shape is remembered per object, so make a new one once the rules are complete.
  const puzzle = { ...spec };
  const values = [...full];
  const order = shuffle(Array.from({ length: Math.ceil(values.length / 2) }, (_, i) => i), rng);
  let left = values.length;
  for (const cell of order) {
    const pair = [...new Set([cell, values.length - 1 - cell])];
    if (left - pair.length < givens) continue;
    const kept = pair.map((i) => values[i]);
    for (const i of pair) values[i] = 0;
    if (search(puzzle, values, 2, undefined, BUDGET)?.length === 1) left -= pair.length;
    else pair.forEach((i, k) => (values[i] = kept[k]));
  }
  return { ...puzzle, givens: values };
}
