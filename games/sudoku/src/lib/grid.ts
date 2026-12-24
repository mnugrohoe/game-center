/** The shape of a board: cells are numbered row by row, digits are bit masks (bit 0 = digit 1). */

export type Size = 4 | 6 | 9;

export interface Shape {
  size: Size;
  /** Rows and columns of one box. */
  boxRows: number;
  boxCols: number;
  rows: number[][];
  cols: number[][];
  boxes: number[][];
  units: number[][];
  /** The cells that share a row, column, or box with a cell. */
  peers: number[][];
  boxOf: number[];
}

const BOXES: Record<Size, [rows: number, cols: number]> = { 4: [2, 2], 6: [2, 3], 9: [3, 3] };
const cache = new Map<Size, Shape>();

export function shapeOf(size: Size): Shape {
  const known = cache.get(size);
  if (known) return known;
  const [boxRows, boxCols] = BOXES[size];
  const range = Array.from({ length: size }, (_, i) => i);
  const rows = range.map((r) => range.map((c) => r * size + c));
  const cols = range.map((c) => range.map((r) => r * size + c));
  const boxOf = Array.from({ length: size * size }, (_, i) =>
    Math.floor(Math.floor(i / size) / boxRows) * (size / boxCols) + Math.floor((i % size) / boxCols),
  );
  const boxes = range.map((b) => boxOf.flatMap((box, cell) => (box === b ? [cell] : [])));
  const units = [...rows, ...cols, ...boxes];
  const peers = boxOf.map((_, cell) =>
    [...new Set(units.filter((unit) => unit.includes(cell)).flat())].filter((other) => other !== cell),
  );
  const shape: Shape = { size, boxRows, boxCols, rows, cols, boxes, units, peers, boxOf };
  cache.set(size, shape);
  return shape;
}

export const bit = (digit: number): number => 1 << (digit - 1);

export const count = (mask: number): number => {
  let n = 0;
  for (let m = mask; m; m &= m - 1) n++;
  return n;
};

export const digitsOf = (mask: number): number[] => {
  const digits: number[] = [];
  for (let d = 1; mask >> (d - 1); d++) if (mask & bit(d)) digits.push(d);
  return digits;
};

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
