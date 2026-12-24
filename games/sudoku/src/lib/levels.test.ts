// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import { findAnswers } from "./generator";
import { sudokuLevels } from "./levels";
import data from "./levels.json";
import { rateSudoku } from "./reason";
import { answerOf, sudokuRules, type SudokuBoard } from "./rules";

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

  it("never changes a given", () => {
    expect(sudokuRules.applyMove(puzzle, start, { cell: given, digit: 0 }, {})).toBeNull();
    expect(sudokuRules.applyMove(puzzle, start, { cell: given, note: 1 }, {})).toBeNull();
  });

  it("keeps notes, and a placed digit takes its note from the cells it sees, with one undo", () => {
    let session: Session<SudokuBoard> = startSession(sudokuRules, level);
    const other = puzzle.givens.findIndex((d, i) => d === 0 && i !== open && Math.floor(i / puzzle.size) === Math.floor(open / puzzle.size));
    session = reduce(sudokuRules, level, session, { type: "move", move: { cell: other, note: answer[open] }, now: 1 });
    expect(session.board.notes[other]).toBe(1 << (answer[open] - 1));
    session = reduce(sudokuRules, level, session, { type: "move", move: { cell: open, digit: answer[open] }, now: 2 });
    expect(session.board.notes[other]).toBe(0);
    session = reduce(sudokuRules, level, session, { type: "undo", now: 3 });
    expect([session.board.digits[open], session.board.notes[other]]).toEqual([0, 1 << (answer[open] - 1)]);
  });

  it("finds a wrong digit, and the hint takes it away first", () => {
    const board = sudokuRules.applyMove(puzzle, start, { cell: open, digit: wrong }, {})!.board;
    expect(sudokuRules.wrongPlaces(puzzle, board)).toEqual([String(open)]);
    expect(sudokuRules.hint(puzzle, board)).toEqual({ move: { cell: open, digit: 0 }, reason: "fixWrong" });
  });

  it("is won by any full board without two equal digits in a row, column, or box", () => {
    const solved = sudokuRules.solve(puzzle, start)!;
    expect(sudokuRules.status(puzzle, solved, {})).toBe("won");
    expect(sudokuRules.violations(puzzle, solved)).toBe(0);
  });
});
