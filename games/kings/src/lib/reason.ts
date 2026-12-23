/**
 * Solves Kings the way a person does, one justified step at a time.
 * Used for hints, for checking a board, and as the bot that rates levels.
 */

/** 0 = empty, 1 = crossed out, 2 = king. */
export type Mark = 0 | 1 | 2;
export type Marks = Mark[][];
export type Cell = [r: number, c: number];

export interface KingsLevelPuzzle {
  size: number;
  /** The region of every cell, a number from 0. */
  regions: number[][];
}

/**
 * single: a row, column, or region has one cell left. line: a region lies in one row or column, or the other way around.
 * noRoom: a king here would leave another row, column, or region without a cell. lines: the same as line, for two at once.
 * free: several solutions are left and any of them is right.
 */
export type Reason = "single" | "line" | "noRoom" | "lines" | "whatIf" | "free";
export interface Step {
  cells: Cell[];
  mark: 1 | 2;
  /** The cells that force it. */
  because?: Cell[];
}

/** Mental effort of one step, and the seconds it takes a normal player. Bot estimates. */
const COST: Record<Reason, { effort: number; seconds: number }> = {
  single: { effort: 1, seconds: 3 },
  line: { effort: 2, seconds: 5 },
  noRoom: { effort: 4, seconds: 9 },
  lines: { effort: 6, seconds: 14 },
  whatIf: { effort: 12, seconds: 25 },
  free: { effort: 12, seconds: 25 },
};

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
export const emptyMarks = (size: number): Marks => range(size).map(() => range(size).map((): Mark => 0));
export const copyMarks = (marks: Marks): Marks => marks.map((row) => [...row]);
const keyOf = ([r, c]: Cell): string => `${r}-${c}`;

/** Two kings in these cells break a rule. */
export const attacks = ({ regions }: KingsLevelPuzzle, [r1, c1]: Cell, [r2, c2]: Cell): boolean =>
  (r1 !== r2 || c1 !== c2) &&
  (r1 === r2 || c1 === c2 || regions[r1][c1] === regions[r2][c2] || (Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1));

export const kingsOn = (marks: Marks): Cell[] =>
  marks.flatMap((row, r) => row.flatMap((mark, c): Cell[] => (mark === 2 ? [[r, c]] : [])));

/** Up to `max` solutions that keep every mark, each as the column of the king per row. */
export function findSolutions({ size, regions }: KingsLevelPuzzle, marks: Marks, max: number): number[][] {
  const found: number[][] = [];
  const columns: number[] = [];
  const search = (usedColumns: number, usedRegions: number): void => {
    const r = columns.length;
    if (r === size) {
      found.push([...columns]);
      return;
    }
    const king = marks[r].indexOf(2);
    for (let c = 0; c < size && found.length < max; c++) {
      if (king < 0 ? marks[r][c] === 1 : c !== king) continue;
      const region = 1 << regions[r][c];
      if (usedColumns & (1 << c) || usedRegions & region || (r > 0 && Math.abs(columns[r - 1] - c) <= 1)) continue;
      columns.push(c);
      search(usedColumns | (1 << c), usedRegions | region);
      columns.pop();
    }
  };
  if (marks.every((row) => row.filter((mark) => mark === 2).length <= 1)) search(0, 0);
  return found;
}

const canFinish = (puzzle: KingsLevelPuzzle, marks: Marks): boolean => findSolutions(puzzle, marks, 1).length > 0;

/** Rows, columns, and regions, each as a list of cells. */
interface Units {
  row: Cell[][];
  column: Cell[][];
  region: Cell[][];
}

function unitsOf({ size, regions }: KingsLevelPuzzle): Units {
  const cells = range(size).flatMap((r) => range(size).map((c): Cell => [r, c]));
  const by = (of: (cell: Cell) => number) => range(size).map((i) => cells.filter((cell) => of(cell) === i));
  return { row: by(([r]) => r), column: by(([, c]) => c), region: by(([r, c]) => regions[r][c]) };
}

/** For every unit without a king, the cells where one can still stand. */
function openUnits(puzzle: KingsLevelPuzzle, units: Units, marks: Marks): Units {
  const kings = kingsOn(marks);
  const isOpen = (cell: Cell): boolean => marks[cell[0]][cell[1]] === 0 && !kings.some((king) => attacks(puzzle, king, cell));
  const left = (list: Cell[][]) => list.map((cells) => (cells.some(([r, c]) => marks[r][c] === 2) ? [] : cells.filter(isOpen)));
  return { row: left(units.row), column: left(units.column), region: left(units.region) };
}

const allOf = ({ row, column, region }: Units): Cell[][] => [...region, ...row, ...column].filter((cells) => cells.length > 0);

/** `count` regions that lie in `count` lines need all of those lines, and the other way around. */
function byLines(puzzle: KingsLevelPuzzle, open: Units, count: 1 | 2): Step[] {
  const indexIn = {
    row: ([r]: Cell) => r,
    column: ([, c]: Cell) => c,
    region: ([r, c]: Cell) => puzzle.regions[r][c],
  };
  const steps: Step[] = [];
  for (const [from, to] of [["region", "row"], ["region", "column"], ["row", "region"], ["column", "region"]] as const) {
    const ids = range(puzzle.size).filter((i) => open[from][i].length > 0);
    const groups = count === 1 ? ids.map((i) => [i]) : ids.flatMap((i, at) => ids.slice(at + 1).map((j) => [i, j]));
    for (const group of groups) {
      const because = group.flatMap((i) => open[from][i]);
      const targets = [...new Set(because.map(indexIn[to]))];
      if (targets.length !== count) continue;
      const cells = targets.flatMap((i) => open[to][i]).filter((cell) => !group.includes(indexIn[from](cell)));
      if (cells.length > 0) steps.push({ cells, mark: 1, because });
    }
  }
  return steps;
}

function byRoom(puzzle: KingsLevelPuzzle, open: Units): Step[] {
  const all = open.row.flat();
  return allOf(open).flatMap((because) => {
    const inside = new Set(because.map(keyOf));
    const cells = all.filter((cell) => !inside.has(keyOf(cell)) && because.every((other) => attacks(puzzle, cell, other)));
    return cells.length > 0 ? [{ cells, mark: 1 as const, because }] : [];
  });
}

const bySingle = (units: Units, open: Units): Step[] =>
  (["region", "row", "column"] as const).flatMap((kind) =>
    open[kind].flatMap((cells, i): Step[] =>
      cells.length === 1 ? [{ cells, mark: 2, because: units[kind][i].filter((cell) => keyOf(cell) !== keyOf(cells[0])) }] : [],
    ),
  );

/** A king here ends, with only forced kings after it, in a row, column, or region without a cell. */
function byTrial(puzzle: KingsLevelPuzzle, units: Units, open: Units, marks: Marks): Step[] {
  return open.row.flat().flatMap((cell): Step[] => {
    let trial = place(marks, { cells: [cell], mark: 2 });
    for (;;) {
      const left = openUnits(puzzle, units, trial);
      const stuck = (["row", "column", "region"] as const).some((kind) =>
        units[kind].some((cells, i) => left[kind][i].length === 0 && !cells.some(([r, c]) => trial[r][c] === 2)),
      );
      if (stuck) return [{ cells: [cell], mark: 1 }];
      const [next] = bySingle(units, left);
      if (!next) return [];
      trial = place(trial, next);
    }
  });
}

export function place(marks: Marks, { cells, mark }: { cells: Cell[]; mark: Mark }): Marks {
  const next = copyMarks(marks);
  for (const [r, c] of cells) next[r][c] = mark;
  return next;
}

const unique = (steps: Step[]): Step[] => [...new Map(steps.map((step) => [step.cells.map(keyOf).join(), step])).values()];

/** The easiest kind of step that works on this board, with every place it applies to. */
function findSteps(puzzle: KingsLevelPuzzle, units: Units, marks: Marks): { reason: Reason; steps: Step[] } | null {
  const open = openUnits(puzzle, units, marks);
  for (const [reason, find] of [
    ["single", () => bySingle(units, open)],
    ["line", () => byLines(puzzle, open, 1)],
    ["noRoom", () => byRoom(puzzle, open)],
    ["lines", () => byLines(puzzle, open, 2)],
    ["whatIf", () => byTrial(puzzle, units, open, marks)],
  ] as const) {
    const steps = unique(find());
    if (steps.length > 0) return { reason, steps };
  }
  // Several solutions are left: take a king of one of them.
  const [columns] = findSolutions(puzzle, marks, 1);
  const r = marks.findIndex((row) => !row.includes(2));
  return columns && r >= 0 ? { reason: "free", steps: [{ cells: [[r, columns[r]]], mark: 2 }] } : null;
}

/** The easiest correct step from a board that can still be finished. */
export function nextStep(puzzle: KingsLevelPuzzle, marks: Marks): (Step & { reason: Reason }) | null {
  const found = findSteps(puzzle, unitsOf(puzzle), marks);
  return found && { ...found.steps[0], reason: found.reason };
}

/** Splits the board into marks that can stay and marks that must change. Kings are kept before crosses. */
export function keepPossible(puzzle: KingsLevelPuzzle, marks: Marks): { kept: Marks; wrong: Cell[] } {
  if (canFinish(puzzle, marks)) return { kept: copyMarks(marks), wrong: [] };
  let kept = emptyMarks(puzzle.size);
  const wrong: Cell[] = [];
  for (const mark of [2, 1] as const) {
    for (const cell of range(puzzle.size ** 2).map((i): Cell => [Math.floor(i / puzzle.size), i % puzzle.size])) {
      if (marks[cell[0]][cell[1]] !== mark) continue;
      const next = place(kept, { cells: [cell], mark });
      if (canFinish(puzzle, next)) kept = next;
      else wrong.push(cell);
    }
  }
  return { kept, wrong };
}

export interface Rating {
  effort: number;
  /** Estimated solving time in seconds. */
  par: number;
  /** How many steps need each way of thinking. */
  steps: Record<Reason, number>;
}

/** Null when the puzzle has no solution. */
export function rateKings(puzzle: KingsLevelPuzzle): Rating | null {
  const units = unitsOf(puzzle);
  let marks = emptyMarks(puzzle.size);
  if (!canFinish(puzzle, marks)) return null;
  let effort = 0;
  let seconds = 5;
  const steps: Record<Reason, number> = { single: 0, line: 0, noRoom: 0, lines: 0, whatIf: 0, free: 0 };
  while (kingsOn(marks).length < puzzle.size) {
    const found = findSteps(puzzle, units, marks);
    if (!found) return null;
    // Fewer places to go on means a longer search for the next step.
    const search = 1 + 1 / found.steps.length;
    effort += COST[found.reason].effort * search;
    seconds += COST[found.reason].seconds * search;
    steps[found.reason]++;
    marks = place(marks, found.steps[0]);
  }
  return { effort: Math.round(effort * 10) / 10, par: Math.round(seconds), steps };
}
