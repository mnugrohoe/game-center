/** A board of paint: one color per cell. An area is all cells of one color that touch by a side. */

export interface SplashPuzzle {
  width: number;
  height: number;
  colors: number;
  cells: number[];
  /** The fewest taps that make the board one color. */
  shortest: number;
}

export interface Size {
  width: number;
  height: number;
}

export function besides({ width, height }: Size, cell: number): number[] {
  const x = cell % width;
  return [
    ...(cell >= width ? [cell - width] : []),
    ...(x < width - 1 ? [cell + 1] : []),
    ...(cell < width * (height - 1) ? [cell + width] : []),
    ...(x > 0 ? [cell - 1] : []),
  ];
}

/** The cells of the area that holds this cell. */
export function areaAt(size: Size, cells: readonly number[], start: number): number[] {
  const found = new Set([start]);
  for (const cell of found) for (const next of besides(size, cell)) if (cells[next] === cells[start]) found.add(next);
  return [...found];
}

/** Every area, in the order of its first cell. */
export function areasOf(size: Size, cells: readonly number[]): number[][] {
  const seen = new Set<number>();
  return cells.flatMap((_, cell) => {
    if (seen.has(cell)) return [];
    const area = areaAt(size, cells, cell);
    area.forEach((at) => seen.add(at));
    return [area];
  });
}

export function pour(size: Size, cells: readonly number[], cell: number, color: number): number[] {
  const next = [...cells];
  for (const at of areaAt(size, cells, cell)) next[at] = color;
  return next;
}

/**
 * The way paint floods some cells from one of them, breadth first: ring by ring, each a step further by a side than the
 * one before. A cell that cannot be reached comes with the last ring.
 */
export function ringsFrom(size: Size, cells: readonly number[], start: number): number[][] {
  const left = new Set(cells);
  const rings: number[][] = [];
  let ring = left.delete(start) ? [start] : [];
  while (ring.length > 0) {
    rings.push(ring);
    ring = ring.flatMap((cell) => besides(size, cell).filter((next) => left.delete(next)));
  }
  if (left.size > 0) rings.push([...left]);
  return rings;
}

export const oneColor = (cells: readonly number[]) => cells.every((color) => color === cells[0]);
