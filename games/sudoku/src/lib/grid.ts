/** The shape of a board: cells are numbered row by row, digits are bit masks (bit 0 = digit 1). */

export type Size = 4 | 6 | 9;

import { bit, count, digitsOf } from "./bits";
import { cluesOf, neighbourClues, type Clue } from "./clues";
import type { Marks } from "./marks";

/** A cage: its cells hold different digits that add up to the sum. */
export interface Cage {
  sum: number;
  cells: number[];
}

/** A board and the rules it adds to plain Sudoku. */
export interface Spec {
  size: Size;
  /** Jigsaw: the region of every cell, in place of the boxes. */
  regions?: number[];
  /** Both long diagonals hold every digit once. */
  diagonal?: boolean;
  cages?: Cage[];
  /** Digits grow along each line, from its bulb (the first cell). */
  thermos?: number[][];
  /** Cells a chess knight's step, or a king's step, apart never hold the same digit. */
  antiKnight?: boolean;
  antiKing?: boolean;
  /** Cells that share a side never hold consecutive digits. */
  nonConsecutive?: boolean;
  /** Fog: the cells that are clear at the start. What is drawn in the other cells is hidden until they are lit. */
  fog?: number[];
  /** Dots, signs, lines, arrows, and outside clues. */
  marks?: Marks;
}

export interface Shape {
  size: Size;
  /** Rows and columns of one box. */
  boxRows: number;
  boxCols: number;
  rows: number[][];
  cols: number[][];
  /** The boxes, or the regions of a jigsaw. */
  boxes: number[][];
  diagonals: number[][];
  /** Everything that holds every digit exactly once. */
  units: number[][];
  /** The cells that cannot hold the same digit as a cell. */
  peers: number[][];
  boxOf: number[];
  cages: Cage[];
  thermos: number[][];
  clues: Clue[];
  antiKnight: boolean;
  antiKing: boolean;
  nonConsecutive: boolean;
  fog: boolean;
}

const BOXES: Record<Size, [rows: number, cols: number]> = { 4: [2, 2], 6: [2, 3], 9: [3, 3] };
const plain = new Map<Size, Shape>();
const made = new WeakMap<Spec, Shape>();

const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const KING = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

function build({ size, regions, diagonal, cages = [], thermos = [], antiKnight = false, antiKing = false, nonConsecutive = false, fog, marks }: Spec): Shape {
  const [boxRows, boxCols] = BOXES[size];
  const range = Array.from({ length: size }, (_, i) => i);
  const rows = range.map((r) => range.map((c) => r * size + c));
  const cols = range.map((c) => range.map((r) => r * size + c));
  const boxOf =
    regions ??
    Array.from({ length: size * size }, (_, i) =>
      Math.floor(Math.floor(i / size) / boxRows) * (size / boxCols) + Math.floor((i % size) / boxCols),
    );
  const boxes = range.map((b) => boxOf.flatMap((box, cell) => (box === b ? [cell] : [])));
  const diagonals = diagonal ? [range.map((i) => i * size + i), range.map((i) => i * size + size - 1 - i)] : [];
  const units = [...rows, ...cols, ...boxes, ...diagonals];
  const together = [...units, ...cages.map((cage) => cage.cells)];
  const jumps = [...(antiKnight ? KNIGHT : []), ...(antiKing ? KING : [])];
  const apart = (cell: number) =>
    jumps.flatMap(([dr, dc]) => {
      const r = Math.floor(cell / size) + dr;
      const c = (cell % size) + dc;
      return r >= 0 && r < size && c >= 0 && c < size ? [r * size + c] : [];
    });
  const peers = boxOf.map((_, cell) =>
    [...new Set([...together.filter((group) => group.includes(cell)).flat(), ...apart(cell)])].filter((other) => other !== cell),
  );
  const clues = [...cluesOf(size, marks, boxOf), ...(nonConsecutive ? neighbourClues(size) : [])];
  return { size, boxRows, boxCols, rows, cols, boxes, diagonals, units, peers, boxOf, cages, thermos, clues, antiKnight, antiKing, nonConsecutive, fog: !!fog };
}

/** The shape of a plain board by its size, or of a puzzle with its extra rules. */
export function shapeOf(spec: Size | Spec): Shape {
  if (typeof spec !== "number") {
    const known = made.get(spec) ?? build(spec);
    made.set(spec, known);
    return known;
  }
  const known = plain.get(spec) ?? build({ size: spec });
  plain.set(spec, known);
  return known;
}

export { bit, count, digitsOf };

/** What each empty cell can still hold, from the placed digits alone. A filled cell has none. */
export const candidatesOf = (shape: Shape, values: readonly number[]): number[] =>
  values.map((value, cell) =>
    value ? 0 : shape.peers[cell].reduce((mask, peer) => (values[peer] ? mask & ~bit(values[peer]) : mask), (1 << shape.size) - 1),
  );

/** Every way to choose `k` of the items. */
export function choose<T>(items: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  return items.flatMap((item, i) => choose(items.slice(i + 1), k - 1).map((rest) => [item, ...rest]));
}

const sums = new Map<number, number[]>();

/** Every set of `cells` different digits, as a mask, that adds up to `sum`. */
export function sumSets(size: number, cells: number, sum: number): number[] {
  const key = size * 10000 + cells * 100 + sum;
  let known = sums.get(key);
  if (!known) {
    known = [];
    for (let mask = 0; mask < 1 << size; mask++) {
      const digits = digitsOf(mask);
      if (digits.length === cells && digits.reduce((a, b) => a + b, 0) === sum) known.push(mask);
    }
    sums.set(key, known);
  }
  return known;
}
