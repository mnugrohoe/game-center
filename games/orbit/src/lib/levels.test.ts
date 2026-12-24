// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import type { OrbitCellValue } from "../types";
import { orbitLevels } from "./levels";
import data from "./levels.json";
import { completeGrid, copyGrid, rateOrbit, type Grid } from "./reason";
import { orbitRules } from "./rules";
import { checkOrbitComplete } from "./validation";

const isRight = (level: (typeof orbitLevels)[number], board: Grid): boolean =>
  checkOrbitComplete(board, {
    size: level.puzzle.size,
    constraints: level.puzzle.constraints,
  } as Parameters<typeof checkOrbitComplete>[1]);

describe("Orbit levels", () => {
  it("never change once released", () => {
    // One hash per chapter. Once a chapter is on master its line never changes.
    const released = [
      "da241c65945a9837",
      "b6e1f74042fde6e8",
      "473270c13fe7ec44",
      "575b7af3a33dec08",
      "a25392ed290a0682",
      "75683b02f85072d3",
    ];
    const hashes = released.map((_, i) =>
      createHash("sha256").update(JSON.stringify(data[i])).digest("hex").slice(0, 16),
    );
    expect(hashes).toEqual(released);
    expect(data).toHaveLength(released.length);
  });

  it("have unique ids, and every chapter of any length ends with its only boss", () => {
    expect(new Set(orbitLevels.map((l) => l.id)).size).toBe(orbitLevels.length);
    for (const level of orbitLevels) {
      const last = orbitLevels[level.n]?.chapter !== level.chapter;
      expect(level.kind === "boss").toBe(last);
      expect(level.rules.timeLimit !== undefined).toBe(level.kind === "boss");
    }
  });

  it("chapter 1 teaches one way of thinking after the other", () => {
    const steps = orbitLevels.filter((l) => l.chapter === 1).map((l) => rateOrbit(l.puzzle)!.steps);
    const first = (reason: keyof (typeof steps)[number]) => steps.findIndex((s) => s[reason] > 0) + 1;
    expect([first("neighbours"), first("count"), first("line"), first("whatIf")]).toEqual([1, 5, 10, 0]);
  });

  it.each(orbitLevels.map((level) => [level.id, level] as const))("%s is won by its own hints in time", (_, level) => {
    expect(rateOrbit(level.puzzle)).toMatchObject({ par: level.par, effort: level.effort });
    let session: Session<Grid> = startSession(orbitRules, level);
    const empty = session.board.flat().filter((v) => v === 0).length;
    for (let i = 0; i < empty; i++) {
      const hint = orbitRules.hint(level.puzzle, session.board);
      expect(hint).not.toBeNull();
      session = reduce(orbitRules, level, session, {
        type: "move", move: hint!.move, now: (i * level.par * 1000) / empty,
      });
    }
    expect(session.phase).toBe("won");
    expect(session.mistakes).toBe(0);
    expect(isRight(level, session.board)).toBe(true);
  });
});

describe("Orbit rules", () => {
  const level = orbitLevels[5];
  const { puzzle } = level;
  const solution = completeGrid(puzzle, puzzle.grid)!;
  const open = puzzle.grid.flatMap((row, r) => row.flatMap((v, c) => (v === 0 ? [{ r, c }] : [])));

  it("rejects moves on given cells", () => {
    const r = puzzle.grid.findIndex((row) => row.some((v) => v !== 0));
    const c = puzzle.grid[r].findIndex((v) => v !== 0);
    expect(orbitRules.applyMove(puzzle, puzzle.grid, { r, c, v: 0 }, {})).toBeNull();
  });

  it("finds the entry that makes the board impossible, and the hint corrects it", () => {
    const { r, c } = open[0];
    const board = copyGrid(puzzle.grid);
    board[r][c] = (3 - solution[r][c]) as OrbitCellValue;
    expect(orbitRules.wrongPlaces(puzzle, board)).toEqual([`${r}-${c}`]);
    expect(orbitRules.hint(puzzle, board)).toEqual({ move: { r, c, v: solution[r][c] }, reason: "fix" });
  });

  it("explains a hint with the filled cells that force it", () => {
    const empty = Array.from({ length: 4 }, () => [0, 0, 0, 0] as OrbitCellValue[]);
    const hintOn = (row: OrbitCellValue[], constraints: typeof puzzle.constraints = []) => {
      const grid = [row, ...empty.slice(1)];
      return orbitRules.hint({ size: 4, grid, constraints }, grid);
    };
    expect(hintOn([1, 1, 0, 0])).toMatchObject({ move: { r: 0, c: 2, v: 2 }, reason: "neighbours", because: ["0-0", "0-1"] });
    expect(hintOn([1, 0, 0, 0], [{ r1: 0, c1: 0, r2: 0, c2: 1, type: "=" }])).toMatchObject({ move: { r: 0, c: 1, v: 1 }, because: ["0-0"] });
    expect(hintOn([1, 0, 0, 1])).toMatchObject({ reason: "count", because: ["0-0", "0-3"] });
  });

  it("counts too many of one symbol before the line is full", () => {
    const row: OrbitCellValue[] = [1, 1, 0, 1];
    const grid = [row, ...Array.from({ length: 3 }, () => [0, 0, 0, 0] as OrbitCellValue[])];
    expect(orbitRules.violations({ size: 4, grid, constraints: [] }, grid)).toBe(3);
  });

  it("solves whatever the player has filled in, even a board full of broken rules", () => {
    const board = puzzle.grid.map((row) => row.map((v): OrbitCellValue => v || 1));
    expect(isRight(level, orbitRules.solve(puzzle, board)!)).toBe(true);
    expect(orbitRules.status(puzzle, board, {})).toBe("playing");
  });

  it("accepts every solution of a puzzle that has more than one", () => {
    const loose = { size: 4, grid: Array.from({ length: 4 }, () => [0, 0, 0, 0] as OrbitCellValue[]), constraints: [] };
    const a = orbitRules.solve(loose, loose.grid)!;
    const b = a.map((row) => row.map((v) => (3 - v) as OrbitCellValue));
    expect(orbitRules.status(loose, a, {})).toBe("won");
    expect(orbitRules.status(loose, b, {})).toBe("won");
    expect(rateOrbit(loose)!.steps.free).toBeGreaterThan(0);
    expect(orbitRules.hint(loose, loose.grid)).toMatchObject({ reason: "free" });
    // Check follows the rules too: no entry of either solution is wrong, also while the board is half full.
    for (const solution of [a, b]) {
      const half = solution.map((row, r) => (r < 2 ? row : row.map((): OrbitCellValue => 0)));
      expect(orbitRules.wrongPlaces(loose, solution)).toEqual([]);
      expect(orbitRules.wrongPlaces(loose, half)).toEqual([]);
    }
  });
});
