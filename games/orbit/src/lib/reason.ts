/**
 * Solves Orbit the way a person does, one justified step at a time.
 * Used for hints, for checking a board, and as the bot that rates levels.
 *
 * Every rule of Orbit lives inside a single row or column (a link joins two neighbours),
 * so "this line has no valid filling left" finds every contradiction.
 */
import type { OrbitCellValue, OrbitConstraint } from "../types";

export type Grid = OrbitCellValue[][];
export interface OrbitLevelPuzzle {
  size: number;
  grid: Grid;
  constraints: OrbitConstraint[];
}

/** "free": several solutions are left and any of them is right. */
export type Reason = "neighbours" | "count" | "line" | "whatIf" | "free";
interface Cell {
  r: number;
  c: number;
}
export interface Step extends Cell {
  v: OrbitCellValue;
  /** The filled cells that force it. */
  because?: Cell[];
}
interface Found {
  reason: Reason;
  steps: Step[];
}

/** Mental effort of one step, and the seconds it takes a normal player. Bot estimates. */
const COST: Record<Reason, { effort: number; seconds: number }> = {
  neighbours: { effort: 1, seconds: 2 },
  count: { effort: 2, seconds: 3 },
  line: { effort: 4, seconds: 7 },
  whatIf: { effort: 10, seconds: 18 },
  free: { effort: 10, seconds: 18 },
};

const other = (v: OrbitCellValue): OrbitCellValue => (v === 1 ? 2 : 1);
export const copyGrid = (grid: Grid): Grid => grid.map((row) => [...row]);

const patternCache = new Map<number, OrbitCellValue[][]>();
/** Every full line with equal halves and never three in a row. */
function patterns(size: number): OrbitCellValue[][] {
  const known = patternCache.get(size);
  if (known) return known;
  const out: OrbitCellValue[][] = [];
  const grow = (line: OrbitCellValue[]): void => {
    const n = line.length;
    if (n === size) {
      out.push(line);
      return;
    }
    for (const v of [1, 2] as const) {
      if (n > 1 && line[n - 1] === v && line[n - 2] === v) continue;
      if (line.filter((x) => x === v).length === size / 2) continue;
      grow([...line, v]);
    }
  };
  grow([]);
  patternCache.set(size, out);
  return out;
}

interface Line {
  cells: Cell[];
  /** links[i] joins cell i and i + 1. */
  links: (OrbitConstraint["type"] | undefined)[];
}

function linesOf({ size, constraints }: OrbitLevelPuzzle): Line[] {
  const link = (r1: number, c1: number, r2: number, c2: number) =>
    constraints.find(
      (k) =>
        (k.r1 === r1 && k.c1 === c1 && k.r2 === r2 && k.c2 === c2) ||
        (k.r1 === r2 && k.c1 === c2 && k.r2 === r1 && k.c2 === c1),
    )?.type;
  const index = Array.from({ length: size }, (_, i) => i);
  return [
    ...index.map((r) => ({
      cells: index.map((c) => ({ r, c })),
      links: index.slice(1).map((c) => link(r, c - 1, r, c)),
    })),
    ...index.map((c) => ({
      cells: index.map((r) => ({ r, c })),
      links: index.slice(1).map((r) => link(r - 1, c, r, c)),
    })),
  ];
}

const fillings = (line: Line, grid: Grid, size: number): OrbitCellValue[][] =>
  patterns(size).filter(
    (p) =>
      line.cells.every(({ r, c }, i) => grid[r][c] === 0 || grid[r][c] === p[i]) &&
      line.links.every((type, i) => !type || (type === "=") === (p[i] === p[i + 1])),
  );

/** Forced by the two cells next to it: a pair, a sandwich, or a link. */
function byNeighbours(line: Line, grid: Grid): Step[] {
  const at = (i: number): OrbitCellValue => {
    const cell = line.cells[i];
    return cell ? grid[cell.r][cell.c] : 0;
  };
  return line.cells.flatMap(({ r, c }, i) => {
    if (grid[r][c] !== 0) return [];
    for (const [a, b] of [[i - 2, i - 1], [i - 1, i + 1], [i + 1, i + 2]]) {
      if (at(a) !== 0 && at(a) === at(b)) {
        return [{ r, c, v: other(at(a)), because: [line.cells[a], line.cells[b]] }];
      }
    }
    for (const [neighbour, type] of [[i - 1, line.links[i - 1]], [i + 1, line.links[i]]] as const) {
      const v = at(neighbour);
      if (type && v !== 0) return [{ r, c, v: type === "=" ? v : other(v), because: [line.cells[neighbour]] }];
    }
    return [];
  });
}

/** One symbol already has its half of the line. */
function byCount(line: Line, grid: Grid, size: number): Step[] {
  const values = line.cells.map(({ r, c }) => grid[r][c]);
  for (const v of [1, 2] as const) {
    const because = line.cells.filter((_, i) => values[i] === v);
    if (because.length === size / 2) {
      return line.cells.filter((_, i) => values[i] === 0).map(({ r, c }) => ({ r, c, v: other(v), because }));
    }
  }
  return [];
}

/** The same in every filling of the line that is still possible. */
function byLine(line: Line, grid: Grid, size: number): Step[] {
  const left = fillings(line, grid, size);
  const because = line.cells.filter(({ r, c }) => grid[r][c] !== 0);
  return line.cells.flatMap(({ r, c }, i) =>
    grid[r][c] === 0 && left.every((p) => p[i] === left[0][i]) ? [{ r, c, v: left[0][i], because }] : [],
  );
}

const unique = (steps: Step[]): Step[] => [...new Map(steps.map((s) => [`${s.r}-${s.c}`, s])).values()];

/** A row or column that cannot be completed any more. */
const isBroken = (lines: Line[], grid: Grid, size: number): boolean =>
  lines.some((line) => fillings(line, grid, size).length === 0);

/** Fills everything the line rules force. False when that ends in a contradiction. */
function propagate(lines: Line[], grid: Grid, size: number): boolean {
  for (;;) {
    if (isBroken(lines, grid, size)) return false;
    const steps = lines.flatMap((line) => byLine(line, grid, size));
    if (steps.length === 0) return true;
    for (const { r, c, v } of steps) {
      if (grid[r][c] !== 0 && grid[r][c] !== v) return false;
      grid[r][c] = v;
    }
  }
}

/** The easiest kind of step that works on this board, with every cell it applies to. */
function findSteps(puzzle: OrbitLevelPuzzle, lines: Line[], grid: Grid): Found | null {
  const { size } = puzzle;
  for (const [reason, find] of [
    ["neighbours", byNeighbours],
    ["count", byCount],
    ["line", byLine],
  ] as const) {
    const steps = unique(lines.flatMap((line) => find(line, grid, size)));
    if (steps.length > 0) return { reason, steps };
  }
  const steps: Step[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] !== 0) continue;
      for (const v of [1, 2] as const) {
        const trial = copyGrid(grid);
        trial[r][c] = v;
        if (!propagate(lines, trial, size)) {
          steps.push({ r, c, v: other(v) });
          break;
        }
      }
    }
  }
  return steps.length > 0 ? { reason: "whatIf", steps } : null;
}

/** A finished board that contains `start`, or null when none exists. */
export function completeGrid(puzzle: OrbitLevelPuzzle, start: Grid): Grid | null {
  const lines = linesOf(puzzle);
  const search = (grid: Grid): Grid | null => {
    if (!propagate(lines, grid, puzzle.size)) return null;
    const r = grid.findIndex((row) => row.includes(0));
    if (r < 0) return grid;
    const c = grid[r].indexOf(0);
    for (const v of [1, 2] as const) {
      const trial = copyGrid(grid);
      trial[r][c] = v;
      const done = search(trial);
      if (done) return done;
    }
    return null;
  };
  return search(copyGrid(start));
}

/**
 * Splits the player's board into entries that can stay and entries that must change.
 * Entries are kept in reading order as long as the board can still be finished.
 */
export function keepPossible(puzzle: OrbitLevelPuzzle, board: Grid): { kept: Grid; wrong: Step[] } {
  if (completeGrid(puzzle, board)) return { kept: copyGrid(board), wrong: [] };
  const kept = copyGrid(puzzle.grid);
  const wrong: Step[] = [];
  for (let r = 0; r < puzzle.size; r++) {
    for (let c = 0; c < puzzle.size; c++) {
      if (board[r][c] === 0 || kept[r][c] !== 0) continue;
      kept[r][c] = board[r][c];
      if (!completeGrid(puzzle, kept)) {
        wrong.push({ r, c, v: board[r][c] });
        kept[r][c] = 0;
      }
    }
  }
  return { kept, wrong };
}

/** The easiest correct step from a board that can still be finished. */
export function nextStep(puzzle: OrbitLevelPuzzle, board: Grid): (Step & { reason: Reason }) | null {
  const found = findSteps(puzzle, linesOf(puzzle), board);
  if (found) return { ...found.steps[0], reason: found.reason };
  const done = completeGrid(puzzle, board);
  const r = board.findIndex((row) => row.includes(0));
  if (!done || r < 0) return null;
  const c = board[r].indexOf(0);
  return { r, c, v: done[r][c], reason: "free" };
}

export interface Rating {
  effort: number;
  /** Estimated solving time in seconds. */
  par: number;
  /** How many steps need each way of thinking. */
  steps: Record<Reason, number>;
}

/** Null when the puzzle has no solution. */
export function rateOrbit(puzzle: OrbitLevelPuzzle): Rating | null {
  const lines = linesOf(puzzle);
  const grid = copyGrid(puzzle.grid);
  if (isBroken(lines, grid, puzzle.size)) return null;
  let effort = 0;
  let seconds = 5;
  const steps: Record<Reason, number> = { neighbours: 0, count: 0, line: 0, whatIf: 0, free: 0 };
  while (grid.some((row) => row.includes(0))) {
    let found = findSteps(puzzle, lines, grid);
    if (!found) {
      const step = nextStep(puzzle, grid);
      if (!step) return null;
      found = { reason: step.reason, steps: [step] };
    }
    const { effort: cost, seconds: time } = COST[found.reason];
    // Fewer places to go on means a longer search for the next step.
    const search = 1 + 1 / found.steps.length;
    effort += cost * search;
    seconds += time * search;
    steps[found.reason]++;
    const { r, c, v } = found.steps[0];
    grid[r][c] = v;
  }
  return { effort: Math.round(effort * 10) / 10, par: Math.round(seconds), steps };
}

/** How many ways the board can be completed, counted up to `max`. */
export function countSolutions(puzzle: OrbitLevelPuzzle, max = 2): number {
  const grid = copyGrid(puzzle.grid);
  let found = 0;
  const search = (): void => {
    const r = grid.findIndex((row) => row.includes(0));
    if (r < 0) {
      found++;
      return;
    }
    const c = grid[r].indexOf(0);
    for (const value of [1, 2] as const) {
      if (found >= max) break;
      grid[r][c] = value;
      if (completeGrid(puzzle, grid)) search();
      grid[r][c] = 0;
    }
  };
  if (completeGrid(puzzle, grid)) search();
  return found;
}
