/**
 * Solves Trail the way a person does, one justified link at a time.
 * Used for hints, for checking a board, and as the bot that rates levels.
 *
 * A board is the set of links drawn between cells. Cells are counted row by row from 0.
 */

export interface TrailLevelPuzzle {
  width: number;
  height: number;
  /** The cell of number 1, then of number 2, and so on. */
  numbers: number[];
  /** Pairs of neighbours that no line can pass between. */
  walls: [number, number][];
}

/** "3-4": the two cells, the smaller first. */
export type Link = string;

/**
 * two: a cell has no other side left than the ones the line needs. loop: the other side would close a loop.
 * order: the other side would put the numbers out of order. free: the answer, when no rule of thumb gives the link.
 */
export type Reason = "two" | "loop" | "order" | "free";
const WAYS = ["two", "loop", "order"] as const;

export interface Step {
  link: Link;
  reason: Reason;
  /** The cell that forces the link. */
  cell: number;
}

/** Mental effort of one link, and the seconds it takes a normal player. Bot estimates. */
const COST: Record<Reason, { effort: number; seconds: number }> = {
  two: { effort: 1, seconds: 1.5 },
  loop: { effort: 2, seconds: 4 },
  order: { effort: 4, seconds: 7 },
  free: { effort: 12, seconds: 25 },
};

export const linkOf = (a: number, b: number): Link => (a < b ? `${a}-${b}` : `${b}-${a}`);
export const cellsOf = (link: Link): [number, number] => link.split("-").map(Number) as [number, number];

/** The neighbours of every cell that no wall keeps apart. */
export function neighbours({ width, height, walls }: TrailLevelPuzzle): number[][] {
  const blocked = new Set(walls.map(([a, b]) => linkOf(a, b)));
  return Array.from({ length: width * height }, (_, cell) =>
    [
      cell >= width ? cell - width : -1,
      cell % width > 0 ? cell - 1 : -1,
      cell % width < width - 1 ? cell + 1 : -1,
      cell + width < width * height ? cell + width : -1,
    ].filter((other) => other >= 0 && !blocked.has(linkOf(cell, other))),
  );
}

/** The line ends on the first and on the last number, so those take one link; every other cell takes two. */
export const needOf = ({ numbers }: TrailLevelPuzzle, cell: number): number =>
  cell === numbers[0] || cell === numbers[numbers.length - 1] ? 1 : 2;

/** One connected piece of the line. `cells` runs from one end to the other; a loop has no ends. */
export interface Piece {
  cells: number[];
  loop: boolean;
}

export function joinedTo(size: number, links: readonly Link[]): number[][] {
  const joined = Array.from({ length: size }, (): number[] => []);
  for (const link of links) {
    const [a, b] = cellsOf(link);
    joined[a]?.push(b);
    joined[b]?.push(a);
  }
  return joined;
}

/** Every piece with at least one cell, also the cells without a link. No cell may have more than two links. */
export function piecesOf(puzzle: TrailLevelPuzzle, links: readonly Link[]): Piece[] {
  const joined = joinedTo(puzzle.width * puzzle.height, links);
  const seen = new Set<number>();
  const walk = (start: number): number[] => {
    const cells: number[] = [];
    for (let cell: number | undefined = start; cell !== undefined; cell = joined[cell].find((next) => !seen.has(next))) {
      seen.add(cell);
      cells.push(cell);
    }
    return cells;
  };
  const pieces: Piece[] = [];
  // Ends first, so that what is left over can only be a loop.
  joined.forEach((to, cell) => to.length < 2 && !seen.has(cell) && pieces.push({ cells: walk(cell), loop: false }));
  joined.forEach((_, cell) => !seen.has(cell) && pieces.push({ cells: walk(cell), loop: true }));
  return pieces;
}

/**
 * Whether the numbers along a piece can be part of the answer: they follow each other one by one,
 * and the first and the last number share a piece only when the piece fills the board.
 */
export function inOrder({ width, height, numbers }: TrailLevelPuzzle, cells: readonly number[]): boolean {
  const found = cells.map((cell) => numbers.indexOf(cell)).filter((i) => i >= 0);
  const step = found.length > 1 ? found[1] - found[0] : 1;
  if (Math.abs(step) !== 1 || found.some((n, i) => i > 0 && n - found[i - 1] !== step)) return false;
  return cells.length === width * height || !(found.includes(0) && found.includes(numbers.length - 1));
}

/** The cells of the line that starts at number 1, in order. Links that are not joined to it are not part of it. */
export function lineOf({ width, height, numbers }: TrailLevelPuzzle, links: readonly Link[]): number[] {
  const joined = joinedTo(width * height, links);
  const cells = [numbers[0]];
  const seen = new Set(cells);
  for (let cell: number | undefined = joined[numbers[0]][0]; cell !== undefined; cell = joined[cell].find((next) => !seen.has(next))) {
    cells.push(cell);
    seen.add(cell);
  }
  return cells;
}

/** The links along a run of cells. */
export const linksOf = (cells: readonly number[]): Link[] => cells.slice(1).map((cell, i) => linkOf(cells[i], cell));

/**
 * The next link a person can be sure of, the easiest way of thinking first.
 * With `want`, only a way of thinking that gives this very link counts.
 */
export function nextStep(puzzle: TrailLevelPuzzle, links: readonly Link[], want?: Link): Step | null {
  const open = neighbours(puzzle);
  const joined = joinedTo(open.length, links);
  const pieces = piecesOf(puzzle, links);
  const pieceAt = new Map(pieces.flatMap((piece) => piece.cells.map((cell) => [cell, piece] as const)));
  const full = (cell: number) => joined[cell].length >= needOf(puzzle, cell);

  /** Whether the two pieces, joined at these cells, keep the numbers in order. */
  const fits = (a: number, b: number): boolean => {
    const [left, right] = [pieceAt.get(a)!.cells, pieceAt.get(b)!.cells];
    return inOrder(puzzle, [
      ...(left[left.length - 1] === a ? left : [...left].reverse()),
      ...(right[0] === b ? right : [...right].reverse()),
    ]);
  };

  for (let way = 0; way < WAYS.length; way++) {
    for (let cell = 0; cell < open.length; cell++) {
      const missing = needOf(puzzle, cell) - joined[cell].length;
      if (missing <= 0) continue;
      const sides = open[cell].filter(
        (other) =>
          !joined[cell].includes(other) &&
          !full(other) &&
          (way < 1 || pieceAt.get(cell) !== pieceAt.get(other)) &&
          (way < 2 || fits(cell, other)),
      );
      if (sides.length !== missing) continue;
      const link = sides.map((other) => linkOf(cell, other)).find((found) => !want || found === want);
      if (link) return { link, reason: WAYS[way], cell };
    }
  }
  return null;
}

export interface Rating {
  steps: Record<Reason, number>;
  effort: number;
  /** Seconds. */
  par: number;
}

/** What the rules of thumb reach from the empty board, and whether that is the whole line. */
export function solveByThinking(puzzle: TrailLevelPuzzle): { links: Link[]; steps: Rating["steps"]; done: boolean } {
  const links: Link[] = [];
  const steps = { two: 0, loop: 0, order: 0, free: 0 };
  for (let step = nextStep(puzzle, links); step; step = nextStep(puzzle, links)) {
    links.push(step.link);
    steps[step.reason]++;
  }
  const done = links.length === puzzle.width * puzzle.height - 1 && piecesOf(puzzle, links).length === 1;
  return { links, steps, done: done && inOrder(puzzle, piecesOf(puzzle, links)[0].cells) };
}

/** Null when a level cannot be finished without trying things out. */
export function rateTrail(puzzle: TrailLevelPuzzle): Rating | null {
  const { steps, done } = solveByThinking(puzzle);
  if (!done) return null;
  const total = (of: "effort" | "seconds") =>
    (Object.keys(steps) as Reason[]).reduce((sum, reason) => sum + steps[reason] * COST[reason][of], 0);
  return { steps, effort: total("effort"), par: Math.round(total("seconds") / 5) * 5 };
}
