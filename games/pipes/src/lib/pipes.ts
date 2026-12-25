/** The board of Connect Pipe: openings of a piece as bits, turning, and where the water gets. */

export const [UP, RIGHT, DOWN, LEFT] = [1, 2, 4, 8];
export const SIDES = [UP, RIGHT, DOWN, LEFT] as const;

export interface PipesPuzzle {
  width: number;
  height: number;
  /** The cell the water comes from. */
  source: number;
  /** Every piece as it lies at the start: its openings, or one of the bridges below. */
  pieces: number[];
  /** A pipe that leaves the board comes in again on the opposite side. Sandbox only. */
  wrap?: boolean;
}

/*
 * A bridge (sandbox only) has all four openings but two pipes that do not meet, two openings each.
 * CROSS: two straight pipes over each other, nothing to turn. The other two are two bends, one quarter turn apart.
 */
export const CROSS = 15 | 32;
export const BENDS_UP = 15 | 64;
export const BENDS_DOWN = 15 | 128;

/** The openings of each pipe in a piece: two for a bridge, one for everything else. */
export function channels(piece: number): number[] {
  if (piece & 32) return [UP | DOWN, LEFT | RIGHT];
  if (piece & 64) return [UP | RIGHT, DOWN | LEFT];
  if (piece & 128) return [RIGHT | DOWN, LEFT | UP];
  return [piece & 15];
}

/** A quarter turn clockwise. */
export function turn(piece: number): number {
  if (piece & 32) return piece;
  if (piece & (64 | 128)) return piece ^ (64 | 128);
  return ((piece << 1) | (piece >> 3)) & 15;
}

/** Every way a piece can lie: 1 for a cross, 2 for a straight, 4 for the others. */
export function turnsOf(mask: number): number[] {
  const found = [mask];
  for (let next = turn(mask); next !== mask; next = turn(next)) found.push(next);
  return found;
}

export const opposite = (side: number) => turn(turn(side));

/** The cell on that side; -1 past the border, unless the board wraps around. */
export function beside({ width, height, wrap }: PipesPuzzle, cell: number, side: number): number {
  let [x, y] = [cell % width, Math.floor(cell / width)];
  if (side === UP) y--;
  else if (side === RIGHT) x++;
  else if (side === DOWN) y++;
  else x--;
  if (wrap) [x, y] = [(x + width) % width, (y + height) % height];
  return x >= 0 && y >= 0 && x < width && y < height ? y * width + x : -1;
}

/** How the water gets to a pipe: how many pieces from the source, and the side it comes in by (0 at the source). */
export interface Reach {
  depth: number;
  from: number;
}

/** A pipe is one channel of one cell: `cell * 2 + channel`. */
export const pipeOf = (cell: number, channel = 0) => cell * 2 + channel;

/** The pipes the water reaches, from the source through pipes that open to each other, nearest first. */
export function waterOf(puzzle: PipesPuzzle, masks: readonly number[]): Map<number, Reach> {
  const found = new Map<number, Reach>([[pipeOf(puzzle.source), { depth: 0, from: 0 }]]);
  for (const [pipe, { depth }] of found) {
    const cell = pipe >> 1;
    const open = channels(masks[cell])[pipe & 1];
    for (const side of SIDES) {
      const next = beside(puzzle, cell, side);
      if (!(open & side) || next < 0) continue;
      const channel = channels(masks[next]).findIndex((mask) => mask & opposite(side));
      if (channel >= 0 && !found.has(pipeOf(next, channel))) {
        found.set(pipeOf(next, channel), { depth: depth + 1, from: opposite(side) });
      }
    }
  }
  return found;
}

/** Openings that lead past the border or against a closed side. */
export const leaks = (puzzle: PipesPuzzle, masks: readonly number[]): number =>
  masks.reduce(
    (sum, mask, cell) =>
      sum + SIDES.filter((side) => mask & side && !(masks[beside(puzzle, cell, side)] & opposite(side))).length,
    0,
  );

/** Won: the water is in every pipe and runs out nowhere. */
export const complete = (puzzle: PipesPuzzle, masks: readonly number[]) =>
  leaks(puzzle, masks) === 0 &&
  waterOf(puzzle, masks).size === masks.reduce((sum, mask) => sum + channels(mask).length, 0);
