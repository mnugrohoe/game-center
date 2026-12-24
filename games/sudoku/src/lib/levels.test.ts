// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import { findAnswers } from "./generator";
import { sudokuLevels } from "./levels";
import data from "./levels.json";
import { rateSudoku } from "./reason";
import { answerOf, sudokuRules, type Mode, type SudokuBoard } from "./rules";

describe("Sudoku levels", () => {
  it("never change once released", () => {
    // One hash per chapter. Once a chapter is on master its line never changes.
    const released = ["d7c49129ef6f2ecb"];
    const hashes = released.map((_, i) => createHash("sha256").update(JSON.stringify(data[i])).digest("hex").slice(0, 16));
    expect(hashes).toEqual(released);
    expect(data).toHaveLength(released.length);
  });

  it("have unique ids, and every chapter of any length ends with its only boss", () => {
    expect(new Set(sudokuLevels.map((l) => l.id)).size).toBe(sudokuLevels.length);
    for (const level of sudokuLevels) {
      const last = sudokuLevels[level.n]?.chapter !== level.chapter;
      expect(level.kind === "boss").toBe(last);
      expect(level.rules.timeLimit !== undefined).toBe(level.kind === "boss");
    }
  });

  it("chapter 1 grows from 4×4 to 9×9 and needs singles only", () => {
    const first = sudokuLevels.filter((l) => l.chapter === 1);
    expect(first.map((l) => l.puzzle.size)).toEqual([...Array(4).fill(4), ...Array(8).fill(6), ...Array(8).fill(9)]);
    for (const level of first) expect(rateSudoku(level.puzzle, 3)).not.toBeNull();
  });

  it.each(sudokuLevels.map((level) => [level.id, level] as const))("%s has one answer and is won by its own hints in time", (_, level) => {
    const { puzzle, par, effort } = level;
    expect(findAnswers(puzzle.size, puzzle.givens, 2)).toHaveLength(1);
    expect(rateSudoku(puzzle)).toMatchObject({ par, effort });

    const empty = puzzle.givens.filter((d) => d === 0).length;
    let session: Session<SudokuBoard> = startSession(sudokuRules, level);
    for (let i = 0; i < empty; i++) {
      const { move, reason } = sudokuRules.hint(puzzle, session.board)!;
      expect(reason).not.toBe("free");
      session = reduce(sudokuRules, level, session, { type: "move", move, now: (i * par * 1000) / empty });
    }
    expect([session.phase, session.mistakes]).toEqual(["won", 0]);
  });
});

describe("Sudoku rules", () => {
  const level = sudokuLevels[2];
  const { puzzle } = level;
  const answer = answerOf(puzzle)!;
  const open = puzzle.givens.indexOf(0);
  const given = puzzle.givens.findIndex((d) => d > 0);
  const wrong = (answer[open] % puzzle.size) + 1;
  const start = sudokuRules.createBoard(puzzle, {}, 0);

  const put = (cells: number[], value: number, mode: Mode = "digit") => ({ cells, mode, value });
  const second = puzzle.givens.findIndex((d, i) => d === 0 && i !== open && Math.floor(i / puzzle.size) === Math.floor(open / puzzle.size));

  it("never changes a given, but lets it be colored", () => {
    expect(sudokuRules.applyMove(puzzle, start, put([given], 0), {})).toBeNull();
    expect(sudokuRules.applyMove(puzzle, start, put([given], 1, "corner"), {})).toBeNull();
    expect(sudokuRules.applyMove(puzzle, start, put([given], 2, "color"), {})!.board.colors[given]).toBe(2);
  });

  it("marks several cells at once, and a mark comes off only when all of them have it", () => {
    const one = sudokuRules.applyMove(puzzle, start, put([open], 1, "center"), {})!.board;
    const both = sudokuRules.applyMove(puzzle, one, put([open, second], 1, "center"), {})!.board;
    expect([both.center[open], both.center[second], both.corner[open]]).toEqual([1, 1, 0]);
    expect(sudokuRules.applyMove(puzzle, both, put([open, second], 1, "center"), {})!.board.center).toEqual(start.center);
  });

  it("erases the digits first, then the marks, then the colors", () => {
    let board = sudokuRules.applyMove(puzzle, start, put([second], 1, "corner"), {})!.board;
    board = sudokuRules.applyMove(puzzle, board, put([second], 3, "color"), {})!.board;
    board = sudokuRules.applyMove(puzzle, board, put([open], wrong), {})!.board;
    const erase = () => (board = sudokuRules.applyMove(puzzle, board, put([open, second], 0), {})!.board);
    erase();
    expect([board.digits[open], board.colors[second]]).toEqual([0, 3]);
    if (board.corner[second]) erase();
    expect([board.corner[second], board.colors[second]]).toEqual([0, 3]);
    erase();
    expect(board).toEqual(start);
  });

  it("takes a placed digit's mark from the cells it sees, with one undo", () => {
    let session: Session<SudokuBoard> = startSession(sudokuRules, level);
    session = reduce(sudokuRules, level, session, { type: "move", move: put([second], answer[open], "corner"), now: 1 });
    expect(session.board.corner[second]).toBe(1 << (answer[open] - 1));
    session = reduce(sudokuRules, level, session, { type: "move", move: put([open], answer[open]), now: 2 });
    expect(session.board.corner[second]).toBe(0);
    session = reduce(sudokuRules, level, session, { type: "undo", now: 3 });
    expect([session.board.digits[open], session.board.corner[second]]).toEqual([0, 1 << (answer[open] - 1)]);
  });

  it("finds a wrong digit, and the hint takes it away first", () => {
    const board = sudokuRules.applyMove(puzzle, start, put([open], wrong), {})!.board;
    expect(sudokuRules.wrongPlaces(puzzle, board)).toEqual([String(open)]);
    expect(sudokuRules.hint(puzzle, board)).toEqual({ move: put([open], 0), reason: "fixWrong" });
  });

  it("is won by any full board without two equal digits in a row, column, or box", () => {
    const solved = sudokuRules.solve(puzzle, start)!;
    expect(sudokuRules.status(puzzle, solved, {})).toBe("won");
    expect(sudokuRules.violations(puzzle, solved)).toBe(0);
  });
});
