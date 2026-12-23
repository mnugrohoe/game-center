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
    const released = ["0baf492a1b0de139"];
    const hashes = released.map((_, i) =>
      createHash("sha256").update(JSON.stringify(data.slice(i * 20, i * 20 + 20))).digest("hex").slice(0, 16),
    );
    expect(hashes).toEqual(released);
    expect(data).toHaveLength(released.length * 20);
  });

  it("have unique ids and the bonus stage and boss in place", () => {
    expect(new Set(mamboLevels.map((l) => l.id)).size).toBe(mamboLevels.length);
    for (const level of mamboLevels) {
      const place = ((level.n - 1) % 20) + 1;
      expect(level.kind).toBe(place === 20 ? "boss" : place === 15 ? "bonus" : "normal");
      expect(level.rules.timeLimit !== undefined).toBe(level.kind === "boss");
    }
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

  it("solves from any board the player can make, even one full of broken rules", () => {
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
    expect(rateMambo(loose)).toBeNull();
    expect(mamboRules.hint(loose, loose.grid)).not.toBeNull();
  });
});
