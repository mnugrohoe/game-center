import { describe, expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { pipesRules, LOCK, answerOf, isLocked, maskOf } from "./rules";
import { makeBoard, makeTree, type Extras } from "./boards";
import { BENDS_DOWN, BENDS_UP, CROSS, DOWN, LEFT, RIGHT, UP, beside, channels, complete, opposite, pipeOf, turn, turnsOf, waterOf, type PipesPuzzle } from "./pipes";
import { solveByThinking } from "./reason";

/** Every solution without a loop: a full board whose pipes have one link fewer than there are pipes. */
function solutionsOfTree(puzzle: PipesPuzzle): number {
  return solutions(puzzle, (masks) => {
    const ends = masks.reduce((sum, mask) => sum + [UP, RIGHT, DOWN, LEFT].filter((side) => mask & side).length, 0);
    return ends === 2 * (masks.reduce((sum, mask) => sum + channels(mask).length, 0) - 1);
  });
}

/** Every solution, cell after cell; a way that leaks to the border, up, or left is dropped at once. */
function solutions(puzzle: PipesPuzzle, also: (masks: number[]) => boolean = () => true): number {
  const masks: number[] = [];
  const fits = (mask: number, cell: number) =>
    [UP, RIGHT, DOWN, LEFT].every((side) => {
      const next = beside(puzzle, cell, side);
      if (next < 0) return !(mask & side);
      return next >= cell || Boolean(mask & side) === Boolean(masks[next] & opposite(side));
    });
  const count = (cell: number): number =>
    cell === puzzle.pieces.length
      ? Number(complete(puzzle, masks) && also(masks))
      : turnsOf(puzzle.pieces[cell]).reduce((sum, mask) => (fits(mask, cell) ? ((masks[cell] = mask), sum + count(cell + 1)) : sum), 0);
  return count(0);
}

const boards = (width: number, height: number, n: number) => {
  const rng = mkRng(width * 100 + height);
  const made: PipesPuzzle[] = [];
  while (made.length < n) {
    const puzzle = makeBoard(width, height, rng);
    if (puzzle) made.push(puzzle);
  }
  return made;
};

describe("turning", () => {
  it("goes a quarter turn clockwise and comes back", () => {
    expect([turn(1), turn(2), turn(4), turn(8)]).toEqual([2, 4, 8, 1]);
    expect(turnsOf(1)).toHaveLength(4);
    expect(turnsOf(5)).toHaveLength(2);
    expect(turnsOf(15)).toHaveLength(1);
  });
});

describe("water", () => {
  it("goes from the source piece by piece, and knows the side it comes in by", () => {
    // left to right: a dead end, the source in a straight pipe, a dead end turned away
    const puzzle = { width: 3, height: 1, source: 1, pieces: [RIGHT, LEFT | RIGHT, RIGHT] };
    expect([...waterOf(puzzle, puzzle.pieces)]).toEqual([
      [pipeOf(1), { depth: 0, from: 0 }],
      [pipeOf(0), { depth: 1, from: RIGHT }],
    ]);
  });
});

describe("boards", () => {
  it("are one tree without crosses", () => {
    const tree = makeTree(5, 5, mkRng(3))!;
    const openings = tree.reduce((sum, mask) => sum + [1, 2, 4, 8].filter((side) => mask & side).length, 0);
    expect(openings).toBe(2 * (25 - 1));
    expect(tree).not.toContain(15);
    expect(complete({ width: 5, height: 5, source: 0, pieces: tree }, tree)).toBe(true);
  });

  it("have one solution, the one the bot finds, and do not start solved", () => {
    for (const puzzle of boards(3, 4, 40)) {
      expect(solutions(puzzle)).toBe(1);
      expect(complete(puzzle, solveByThinking(puzzle).masks)).toBe(true);
      expect(complete(puzzle, puzzle.pieces)).toBe(false);
    }
  });
});

describe("rules", () => {
  const [puzzle] = boards(4, 4, 1);
  const answer = answerOf(puzzle)!;
  const start = pipesRules.createBoard(puzzle, {}, 0);
  /** A piece that can lie wrong. */
  const cell = puzzle.pieces.findIndex((mask, i) => mask !== answer[i]);

  it("turns a piece, unless it is locked", () => {
    const turned = pipesRules.applyMove(puzzle, start, { cell, type: "turn" }, {})!.board;
    expect(turned[cell]).toBe(turn(start[cell]));
    const locked = pipesRules.applyMove(puzzle, start, { cell, type: "lock" }, {})!.board;
    expect(isLocked(locked[cell])).toBe(true);
    expect(pipesRules.applyMove(puzzle, locked, { cell, type: "turn" }, {})).toBeNull();
    expect(pipesRules.applyMove(puzzle, locked, { cell, type: "lock" }, {})!.board).toEqual(start);
  });

  it("counts only a wrong lock, and a hint puts it right first", () => {
    expect(pipesRules.violations(puzzle, start)).toBe(0);
    const locked = start.with(cell, start[cell] | LOCK);
    expect(pipesRules.violations(puzzle, locked)).toBe(1);
    expect(pipesRules.wrongPlaces(puzzle, locked)).toEqual([String(cell)]);
    expect(pipesRules.hint(puzzle, locked)).toMatchObject({ move: { cell, mask: answer[cell] }, reason: "fix" });
  });

  it("never spends a hint on a piece that already lies right", () => {
    const turnable = answer.flatMap((mask, i) => (turnsOf(mask).length > 1 ? [i] : [])).slice(-3);
    let board = [...answer];
    for (const i of turnable) board = board.with(i, turn(answer[i]));
    for (let i = 0; i < turnable.length; i++) {
      const { move } = pipesRules.hint(puzzle, board)!;
      expect(turnable).toContain(move.cell);
      expect(maskOf(board[move.cell])).not.toBe(answer[move.cell]);
      board = pipesRules.applyMove(puzzle, board, move, {})!.board;
    }
    expect(pipesRules.status(puzzle, board, {})).toBe("won");
  });

  it("can be finished by hints alone", () => {
    let board = start;
    for (let i = 0; i < 16 && pipesRules.status(puzzle, board, {}) === "playing"; i++) {
      const { move } = pipesRules.hint(puzzle, board)!;
      board = pipesRules.applyMove(puzzle, board, move, {})!.board;
      expect(pipesRules.violations(puzzle, board)).toBe(0);
    }
    expect(pipesRules.status(puzzle, board, {})).toBe("won");
    expect(pipesRules.status(puzzle, pipesRules.solve(puzzle, start)!, {})).toBe("won");
  });
});

describe("sandbox extras", () => {
  const made = (width: number, height: number, extras: Extras, n: number) => {
    const rng = mkRng(7);
    const found: PipesPuzzle[] = [];
    for (let tries = 0; tries < 20_000 && found.length < n; tries++) {
      const puzzle = makeBoard(width, height, rng, extras);
      if (puzzle) found.push(puzzle);
    }
    return found;
  };

  it("turns a bridge of bends one way and back, and a straight one not at all", () => {
    expect(turnsOf(CROSS)).toEqual([CROSS]);
    expect(turnsOf(BENDS_UP)).toEqual([BENDS_UP, BENDS_DOWN]);
  });

  it.each([
    ["portals", 3, 4, { wrap: true }],
    ["straight bridges", 4, 4, { bridges: 2 }],
    ["bent bridges", 4, 4, { bridges: 2, bends: true }],
    ["both", 4, 4, { wrap: true, bridges: 1, bends: true }],
  ] as const)("keeps one solution with %s", (_, width, height, extras) => {
    const found = made(width, height, extras, 15);
    expect(found).toHaveLength(15);
    for (const puzzle of found) {
      expect(solutionsOfTree(puzzle)).toBe(1);
      expect(complete(puzzle, solveByThinking(puzzle).masks)).toBe(true);
    }
  });
});
