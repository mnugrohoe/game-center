// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import { makeBoard } from "./boards";
import { trailLevels } from "./levels";
import data from "./levels.json";
import { cellsOf, linkOf, neighbours, piecesOf, rateTrail, type TrailLevelPuzzle } from "./reason";
import { brokenOf, trailRules, type TrailBoard } from "./rules";
import { validateTrail } from "./validation";

/** A plain search, written apart from the bot: the number of lines, up to two. */
function countLines(puzzle: TrailLevelPuzzle): number {
  const { width, height, numbers } = puzzle;
  const open = neighbours(puzzle);
  const size = width * height;
  const seen = new Set<number>([numbers[0]]);
  let found = 0;
  /** Every free cell can still be reached, and at most one of them is a dead end that is not the last number. */
  const hopeless = (at: number) => {
    const free = (cell: number) => !seen.has(cell);
    const start = open[at].find(free);
    const reached = new Set(start === undefined ? [] : [start]);
    for (const cell of reached) for (const next of open[cell]) if (free(next)) reached.add(next);
    if (reached.size < size - seen.size) return true;
    const last = numbers[numbers.length - 1];
    return [...reached].some((cell) => cell !== last && open[cell].filter((next) => free(next) || next === at).length < 2);
  };
  const walk = (at: number, next: number) => {
    if (found >= 2) return;
    if (seen.size === size) {
      if (next === numbers.length && at === numbers[numbers.length - 1]) found++;
      return;
    }
    if (at === numbers[numbers.length - 1] || hopeless(at)) return;
    for (const cell of open[at]) {
      const number = numbers.indexOf(cell);
      if (seen.has(cell) || (number >= 0 && number !== next)) continue;
      seen.add(cell);
      walk(cell, number >= 0 ? next + 1 : next);
      seen.delete(cell);
    }
  };
  walk(numbers[0], 1);
  return found;
}

/** The check of the old game. Its cells are named column first. */
function isRight(puzzle: TrailLevelPuzzle, board: TrailBoard): boolean {
  const { width, height, numbers, walls } = puzzle;
  const name = (cell: number) => `${cell % width}-${Math.floor(cell / width)}` as const;
  const [{ cells }] = piecesOf(puzzle, board);
  const path = (cells[0] === numbers[0] ? cells : [...cells].reverse()).map(name);
  const grid = Object.fromEntries(
    Array.from({ length: width * height }, (_, cell) => [name(cell), numbers.includes(cell) ? String(numbers.indexOf(cell) + 1) : ""]),
  );
  return validateTrail(
    path,
    grid,
    walls.map(([a, b]) => ({ r1: Math.floor(a / width), c1: a % width, r2: Math.floor(b / width), c2: b % width })),
  ).isComplete;
}

describe("Trail levels", () => {
  it("never change once released", () => {
    // One hash per chapter. Once a chapter is on master its line never changes.
    const released = [
      "66fe484cb8d0bc44",
      "e248ba8b46be1a52",
      "f4a97831878806e4",
      "3589c630fe0c3008",
      "65b5ef979f652678",
      "564e6618fc02219b",
    ];
    const hashes = released.map((_, i) =>
      createHash("sha256").update(JSON.stringify(data[i])).digest("hex").slice(0, 16),
    );
    expect(hashes).toEqual(released);
    expect(data).toHaveLength(released.length);
  });

  it("have unique ids, and every chapter of any length ends with its only boss", () => {
    expect(new Set(trailLevels.map((l) => l.id)).size).toBe(trailLevels.length);
    for (const level of trailLevels) {
      const last = trailLevels[level.n]?.chapter !== level.chapter;
      expect(level.kind === "boss").toBe(last);
      expect(level.rules.timeLimit !== undefined).toBe(level.kind === "boss");
    }
  });

  it("chapter 1 teaches one way of thinking after the other", () => {
    const steps = trailLevels.filter((l) => l.chapter === 1).map((l) => rateTrail(l.puzzle)!.steps);
    const first = (reason: keyof (typeof steps)[number]) => steps.findIndex((s) => s[reason] > 0) + 1;
    expect([first("two"), first("loop"), first("order"), first("free")]).toEqual([1, 4, 7, 0]);
  });

  it.each(trailLevels.map((level) => [level.id, level] as const))("%s has one line, found by its own hints in time", { timeout: 60_000 }, (_, level) => {
    const { puzzle, par, effort } = level;
    expect(rateTrail(puzzle)).toMatchObject({ par, effort });
    expect(countLines(puzzle)).toBe(1);

    const count = puzzle.width * puzzle.height - 1;
    let session: Session<TrailBoard> = startSession(trailRules, level);
    for (let i = 0; i < count; i++) {
      const { move } = trailRules.hint(puzzle, session.board)!;
      session = reduce(trailRules, level, session, { type: "move", move, now: (i * par * 1000) / count });
    }
    expect([session.phase, session.mistakes]).toEqual(["won", 0]);
    expect(isRight(puzzle, session.board)).toBe(true);
  });
});

describe("Trail rules", () => {
  // 0 1 2
  // 3 4 5
  // 6 7 8   numbers: 1 in cell 0, 2 in cell 2, 3 in cell 8
  const puzzle: TrailLevelPuzzle = { width: 3, height: 3, numbers: [0, 2, 8], walls: [[3, 4]] };
  const draw = (board: TrailBoard, ...add: [number, number][]) =>
    trailRules.applyMove(puzzle, board, { add: add.map(([a, b]) => linkOf(a, b)), remove: [] }, {})?.board ?? board;

  it("draws no line through a wall, between cells apart, or a link too many", () => {
    expect(draw([], [3, 4])).toEqual([]);
    expect(draw([], [0, 4])).toEqual([]);
    // Cell 0 holds number 1, so it takes one link; cell 1 takes two.
    expect(draw([], [0, 1], [0, 3])).toEqual(["0-1"]);
    expect(draw([], [1, 0], [1, 2], [1, 4])).toEqual(["0-1", "1-2"]);
  });

  it("takes lines away and draws others in one move", () => {
    const board = draw([], [0, 1], [1, 2]);
    expect(trailRules.applyMove(puzzle, board, { add: ["1-4"], remove: ["1-2"] }, {})?.board).toEqual(["0-1", "1-4"]);
    expect(trailRules.applyMove(puzzle, board, { add: ["0-1"], remove: ["7-8"] }, {})).toBeNull();
  });

  it("names a loop, numbers out of order, and the last number reached too early", () => {
    expect(brokenOf(puzzle, draw([], [1, 2], [2, 5], [5, 4], [4, 1])).kind).toBe("loop");
    // From 3 straight to 1, leaving 2 out.
    expect(brokenOf(puzzle, draw([], [8, 7], [7, 4], [4, 1], [1, 0])).kind).toBe("order");
    // 1, 2 and 3 in order, with cells left over.
    expect(brokenOf(puzzle, draw([], [0, 1], [1, 2], [2, 5], [5, 8])).kind).toBe("early");
    expect(brokenOf(puzzle, draw([], [0, 1], [1, 2])).kind).toBeNull();
  });

  const level = trailLevels[11];
  const solution = trailRules.solve(level.puzzle, [])!;

  it("is won by the whole line only, and marks the links that are not part of it", () => {
    expect(trailRules.status(level.puzzle, solution, {})).toBe("won");
    expect(trailRules.status(level.puzzle, solution.slice(1), {})).toBe("playing");
    expect(trailRules.wrongPlaces(level.puzzle, solution)).toEqual([]);
  });

  it("wins from a board full of wrong lines by hints alone", () => {
    const { width, height } = level.puzzle;
    let board: TrailBoard = [];
    const all = neighbours(level.puzzle).flatMap((to, cell) => to.map((other) => linkOf(cell, other)));
    for (const link of all.reverse()) board = trailRules.applyMove(level.puzzle, board, { add: [link], remove: [] }, {})?.board ?? board;
    expect(trailRules.wrongPlaces(level.puzzle, board).length).toBeGreaterThan(0);
    expect(trailRules.hint(level.puzzle, board)!.reason).toBe("fixLink");
    for (let i = 0; i < 3 * width * height && trailRules.status(level.puzzle, board, {}) !== "won"; i++) {
      board = trailRules.applyMove(level.puzzle, board, trailRules.hint(level.puzzle, board)!.move, {})!.board;
    }
    expect(isRight(level.puzzle, board)).toBe(true);
    expect(board.every((link) => cellsOf(link).every((cell) => cell < width * height))).toBe(true);
  });
});

it("makes boards with one line, in every way", () => {
  const rng = mkRng(7);
  for (const size of [4, 5, 6]) {
    for (const mode of ["numbers", "walls", "both"] as const) {
      let puzzle: TrailLevelPuzzle | null = null;
      for (let i = 0; i < 20 && !puzzle; i++) puzzle = makeBoard(size, size, mode, rng);
      expect(countLines(puzzle!)).toBe(1);
    }
  }
});
