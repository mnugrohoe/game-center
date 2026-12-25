/**
 * Fog, a way of showing that works on every variant with drawings inside the board: what is drawn on a dark cell is
 * hidden. The cells of the givens, one patch, and the rules needed to get on are clear at the start, and a right digit
 * of the player clears the 3×3 around it. The givens are always clear, so no digit is ever hidden.
 */
import { shuffle } from "@game-center/puzzle-core";
import type { RngFn } from "@game-center/puzzle-core/types";
import type { Marks } from "./marks";
import { nextDigit, type SudokuLevelPuzzle } from "./reason";

/** A cell and those that touch it, corners included. */
function patch(size: number, cell: number): number[] {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (r + dr >= 0 && r + dr < size && c + dc >= 0 && c + dc < size) out.push(cell + dr * size + dc);
    }
  }
  return out;
}

/** The clear cells for these digits; `answer` tells which of the player's digits are right. */
export function litOf({ size, givens, fog = [] }: SudokuLevelPuzzle, digits: readonly number[], answer: readonly number[]): Set<number> {
  const lit = new Set(fog);
  givens.forEach((given, cell) => {
    if (given) lit.add(cell);
    else if (digits[cell] && digits[cell] === answer[cell]) for (const near of patch(size, cell)) lit.add(near);
  });
  return lit;
}

/**
 * The puzzle with only the rules that are wholly in sight. A rule on several cells counts once all of them are clear,
 * and a clue outside the board is never in fog.
 */
export function visibleOf(puzzle: SudokuLevelPuzzle, lit: ReadonlySet<number>): SudokuLevelPuzzle {
  const { cages, thermos, marks } = puzzle;
  const all = (cells: readonly number[]) => cells.every((cell) => lit.has(cell));
  const inSight: Marks | undefined = marks && {
    ...marks,
    ...(marks.edges && { edges: marks.edges.filter(({ a, b }) => all([a, b])) }),
    ...(marks.lines && { lines: marks.lines.filter(({ cells }) => all(cells)) }),
    ...(marks.arrows && { arrows: marks.arrows.filter(all) }),
    ...(marks.parity && { parity: marks.parity.filter(({ cell }) => lit.has(cell)) }),
    ...(marks.clones && { clones: marks.clones.filter(([one, two]) => all(one) && all(two)) }),
  };
  return {
    ...puzzle,
    ...(cages && { cages: cages.filter((cage) => all(cage.cells)) }),
    ...(thermos && { thermos: thermos.filter(all) }),
    ...(inSight && { marks: inSight }),
  };
}

/** Every rule drawn inside the board, as the cells that must be clear to see it. */
function drawnOn({ cages = [], thermos = [], marks = {} }: SudokuLevelPuzzle): number[][] {
  const { edges = [], lines = [], arrows = [], parity = [], clones = [] } = marks;
  return [
    ...cages.map((cage) => cage.cells),
    ...thermos,
    ...edges.map(({ a, b }) => [a, b]),
    ...lines.map((line) => line.cells),
    ...arrows,
    ...parity.map(({ cell }) => [cell]),
    ...clones.map(([one, two]) => [...one, ...two]),
  ];
}

/** Whether the puzzle can be played through from these clear cells, one proven digit at a time. */
function solves(puzzle: SudokuLevelPuzzle, start: readonly number[]): boolean {
  const { size, givens } = puzzle;
  const digits = [...givens];
  const lit = new Set([...start, ...givens.flatMap((given, cell) => (given ? [cell] : []))]);
  while (digits.includes(0)) {
    const next = nextDigit(visibleOf({ ...puzzle, fog: [] }, lit), digits);
    if (!next) return false;
    digits[next.cell] = next.digit;
    for (const near of patch(size, next.cell)) lit.add(near);
  }
  return true;
}

/**
 * The puzzle with fog, solvable from what is in sight. One patch is clear at the start; while that is not enough, the
 * rule that needs the fewest more cells is cleared too, and at the end every such rule that turns out not to be needed
 * goes dark again. Null when even a clear board is not enough.
 */
export function addFog(puzzle: SudokuLevelPuzzle, rng: RngFn): SudokuLevelPuzzle | null {
  const { size, givens } = puzzle;
  const first = patch(size, Math.floor(rng() * givens.length));
  const rules = shuffle(drawnOn(puzzle), rng);
  const extra: number[][] = [];
  const clear = () => [...new Set([...first, ...extra.flat()])];
  const dark = (cells: number[], lit: ReadonlySet<number>) => cells.filter((cell) => !lit.has(cell)).length;
  while (!solves(puzzle, clear())) {
    const lit = new Set([...clear(), ...givens.flatMap((given, cell) => (given ? [cell] : []))]);
    const [next] = rules.filter((cells) => dark(cells, lit) > 0).sort((a, b) => dark(a, lit) - dark(b, lit));
    if (!next) return null;
    extra.push(next);
  }
  for (let i = extra.length - 1; i >= 0; i--) {
    const [dropped] = extra.splice(i, 1);
    if (!solves(puzzle, clear())) extra.splice(i, 0, dropped);
  }
  return { ...puzzle, fog: clear().sort((a, b) => a - b) };
}
