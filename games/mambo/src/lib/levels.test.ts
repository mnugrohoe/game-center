// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import type { MamboCellValue } from "../types";
import { mamboLevels } from "./levels";
import data from "./levels.json";
import { completeGrid, copyGrid, rateMambo, type Grid } from "./reason";
import { mamboRules } from "./rules";
import { checkMamboComplete } from "./validation";

const isRight = (level: (typeof mamboLevels)[number], board: Grid): boolean =>
  checkMamboComplete(board, {
    size: level.puzzle.size,
    constraints: level.puzzle.constraints,
  } as Parameters<typeof checkMamboComplete>[1]);

describe("Mambo levels", () => {
  it("never change once released", () => {
    // One hash per released chapter. Add a line for a new chapter; never edit an old one.
    const released = ["77ff1442fbf5d580"];
    const hashes = released.map((_, i) =>
      createHash("sha256").update(JSON.stringify(data[i])).digest("hex").slice(0, 16),
    );
    expect(hashes).toEqual(released);
    expect(data).toHaveLength(released.length);
  });

  it("have unique ids, and every chapter of any length ends with its only boss", () => {
    expect(new Set(mamboLevels.map((l) => l.id)).size).toBe(mamboLevels.length);
    for (const level of mamboLevels) {
      const last = mamboLevels[level.n]?.chapter !== level.chapter;
      expect(level.kind === "boss").toBe(last);
      expect(level.rules.timeLimit !== undefined).toBe(level.kind === "boss");
    }
  });

  it("chapter 1 teaches one way of thinking after the other", () => {
    const steps = mamboLevels.filter((l) => l.chapter === 1).map((l) => rateMambo(l.puzzle)!.steps);
    const first = (reason: keyof (typeof steps)[number]) => steps.findIndex((s) => s[reason] > 0) + 1;
    expect([first("neighbours"), first("count"), first("line"), first("whatIf")]).toEqual([1, 5, 10, 0]);
  });

  it.each(mamboLevels.map((level) => [level.id, level] as const))("%s is won by its own hints in time", (_, level) => {
    expect(rateMambo(level.puzzle)).toMatchObject({ par: level.par, effort: level.effort });
    let session: Session<Grid> = startSession(mamboRules, level);
    const empty = session.board.flat().filter((v) => v === 0).length;
    for (let i = 0; i < empty; i++) {
      const hint = mamboRules.hint(level.puzzle, session.board);
      expect(hint).not.toBeNull();
      session = reduce(mamboRules, level, session, {
        type: "move", move: hint!.move, now: (i * level.par * 1000) / empty,
      });
    }
    expect(session.phase).toBe("won");
    expect(session.mistakes).toBe(0);
    expect(isRight(level, session.board)).toBe(true);
  });
});

describe("Mambo rules", () => {
  const level = mamboLevels[5];
  const { puzzle } = level;
  const solution = completeGrid(puzzle, puzzle.grid)!;
  const open = puzzle.grid.flatMap((row, r) => row.flatMap((v, c) => (v === 0 ? [{ r, c }] : [])));

  it("rejects moves on given cells", () => {
    const r = puzzle.grid.findIndex((row) => row.some((v) => v !== 0));
    const c = puzzle.grid[r].findIndex((v) => v !== 0);
    expect(mamboRules.applyMove(puzzle, puzzle.grid, { r, c, v: 0 }, {})).toBeNull();
  });

  it("finds the entry that makes the board impossible, and the hint corrects it", () => {
    const { r, c } = open[0];
    const board = copyGrid(puzzle.grid);
    board[r][c] = (3 - solution[r][c]) as MamboCellValue;
    expect(mamboRules.wrongPlaces(puzzle, board)).toEqual([`${r}-${c}`]);
    expect(mamboRules.hint(puzzle, board)).toEqual({ move: { r, c, v: solution[r][c] }, reason: "fix" });
  });

  it("explains a hint with the filled cells that force it", () => {
    const empty = Array.from({ length: 4 }, () => [0, 0, 0, 0] as MamboCellValue[]);
    const hintOn = (row: MamboCellValue[], constraints: typeof puzzle.constraints = []) => {
      const grid = [row, ...empty.slice(1)];
      return mamboRules.hint({ size: 4, grid, constraints }, grid);
    };
    expect(hintOn([1, 1, 0, 0])).toMatchObject({ move: { r: 0, c: 2, v: 2 }, reason: "neighbours", because: ["0-0", "0-1"] });
    expect(hintOn([1, 0, 0, 0], [{ r1: 0, c1: 0, r2: 0, c2: 1, type: "=" }])).toMatchObject({ move: { r: 0, c: 1, v: 1 }, because: ["0-0"] });
    expect(hintOn([1, 0, 0, 1])).toMatchObject({ reason: "count", because: ["0-0", "0-3"] });
  });

  it("counts too many of one symbol before the line is full", () => {
    const row: MamboCellValue[] = [1, 1, 0, 1];
    const grid = [row, ...Array.from({ length: 3 }, () => [0, 0, 0, 0] as MamboCellValue[])];
    expect(mamboRules.violations({ size: 4, grid, constraints: [] }, grid)).toBe(3);
  });

  it("solves whatever the player has filled in, even a board full of broken rules", () => {
    const board = puzzle.grid.map((row) => row.map((v): MamboCellValue => v || 1));
    expect(isRight(level, mamboRules.solve(puzzle, board)!)).toBe(true);
    expect(mamboRules.status(puzzle, board, {})).toBe("playing");
  });

  it("accepts every solution of a puzzle that has more than one", () => {
    const loose = { size: 4, grid: Array.from({ length: 4 }, () => [0, 0, 0, 0] as MamboCellValue[]), constraints: [] };
    const a = mamboRules.solve(loose, loose.grid)!;
    const b = a.map((row) => row.map((v) => (3 - v) as MamboCellValue));
    expect(mamboRules.status(loose, a, {})).toBe("won");
    expect(mamboRules.status(loose, b, {})).toBe("won");
    expect(rateMambo(loose)!.steps.free).toBeGreaterThan(0);
    expect(mamboRules.hint(loose, loose.grid)).toMatchObject({ reason: "free" });
    // Check follows the rules too: no entry of either solution is wrong, also while the board is half full.
    for (const solution of [a, b]) {
      const half = solution.map((row, r) => (r < 2 ? row : row.map((): MamboCellValue => 0)));
      expect(mamboRules.wrongPlaces(loose, solution)).toEqual([]);
      expect(mamboRules.wrongPlaces(loose, half)).toEqual([]);
    }
  });
});
