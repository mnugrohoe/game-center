import { describe, expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { reduce, startSession } from "@game-center/puzzle-core/game";
import { makeBoard, paint, smallest } from "./boards";
import { outline, squares } from "./outline";
import { splashRules } from "./rules";
import { effort, make } from "./sandbox";
import { solve } from "./solve";
import { areasOf, oneColor, pour, ringsFrom, type SplashPuzzle } from "./splash";

/** A yellow patch inside a pink area, on blue: the owner's example. */
const NESTED: SplashPuzzle = { width: 4, height: 3, colors: 3, cells: [1, 1, 1, 1, 2, 0, 2, 1, 2, 2, 2, 1], shortest: 2 };

/** Every area and every color, breadth first. */
function byForce(size: { width: number; height: number }, colors: number, cells: number[]): number {
  let row = [cells];
  const seen = new Set([cells.join("")]);
  for (let taps = 0; ; taps++) {
    if (row.some(oneColor)) return taps;
    row = row.flatMap((now) =>
      areasOf(size, now).flatMap(([cell]) =>
        Array.from({ length: colors }, (_, color) => pour(size, now, cell, color)).filter((next) => {
          const key = next.join("");
          return !seen.has(key) && Boolean(seen.add(key));
        }),
      ),
    );
  }
}

describe("splash", () => {
  it("joins the patch to the area around it, then all of it to the rest", () => {
    expect(solve(NESTED, NESTED.cells)).toHaveLength(2);
    const once = pour(NESTED, NESTED.cells, 5, 2);
    expect(areasOf(NESTED, once)).toHaveLength(2);
    expect(oneColor(pour(NESTED, once, 4, 1))).toBe(true);
  });

  it("floods an area from a cell, a side at a time", () => {
    // the pink horseshoe, from its lower left end
    const pink = [4, 6, 8, 9, 10];
    expect(ringsFrom(NESTED, pink, 4)).toEqual([[4], [8], [9], [10], [6]]);
    expect(ringsFrom(NESTED, pink, 9)).toEqual([[9], [10, 8], [6, 4]]);
  });

  it("fills only the tapped part of a color that lies apart", () => {
    // blue, pink, blue from top to bottom
    expect(pour({ width: 1, height: 3 }, [1, 2, 1], 0, 2)).toEqual([2, 2, 1]);
  });

  it("finds the same fewest taps as trying everything", () => {
    const rng = mkRng(3);
    for (let i = 0; i < 300; i++) {
      const size = { width: 3, height: 3 };
      const cells = Array.from({ length: 9 }, () => Math.floor(rng() * 4));
      expect(solve(size, cells), cells.join("")).toHaveLength(byForce(size, 4, cells));
    }
  });

  it("paints shapes and makes boards that the found way finishes", () => {
    const rng = mkRng(11);
    let made = 0;
    for (let i = 0; i < 40 && made < 5; i++) {
      const puzzle = makeBoard({ width: 60, height: 80 }, 4, 12, rng);
      if (!puzzle) continue;
      made++;
      expect(areasOf(puzzle, puzzle.cells).every((area) => area.length >= smallest(puzzle))).toBe(true);
      const solved = splashRules.solve(puzzle, splashRules.createBoard(puzzle, {}, 0))!;
      expect(oneColor(solved.cells)).toBe(true);
      expect(solved.taps).toBe(puzzle.shortest);
    }
    expect(made).toBe(5);
    expect(paint({ width: 8, height: 8 }, 3, 4, mkRng(1))).toEqual(paint({ width: 8, height: 8 }, 3, 4, mkRng(1)));
  });

  it("counts taps past the fewest, loses at the limit, and wins on the last tap", () => {
    const start = splashRules.createBoard(NESTED, {}, 0);
    // a fourth color joins nothing, so that tap is wasted
    const puzzle = { ...NESTED, colors: 4 };
    const away = splashRules.applyMove(puzzle, start, { cell: 0, color: 3 }, {})!.board;
    expect(splashRules.wrongPlaces(puzzle, away)).toEqual(["0"]);
    expect(splashRules.hint(puzzle, away)?.reason).toBe("late");
    expect(splashRules.status(puzzle, away, { attempts: 1 })).toBe("lost");
    const once = splashRules.applyMove(NESTED, start, { cell: 5, color: 2 }, {})!.board;
    const twice = splashRules.applyMove(NESTED, once, { cell: 4, color: 1 }, {})!.board;
    expect(splashRules.status(NESTED, twice, { attempts: 2 })).toBe("won");
    expect(splashRules.violations(NESTED, twice)).toBe(0);
    expect(splashRules.applyMove(NESTED, start, { cell: 5, color: 0 }, {})).toBeNull();
  });

  it("counts every wasted tap as a mistake, also on one area and on the winning tap", () => {
    const puzzle = { ...NESTED, colors: 4 };
    const level = { id: "x", n: 1, chapter: 1, kind: "normal" as const, rules: { attempts: 6 }, par: 0, effort: 0, puzzle };
    let state = startSession(splashRules, level, 0);
    // two wasted taps on the same area, then the two that finish it
    for (const [cell, color] of [[0, 3], [0, 0], [5, 2], [4, 0]]) {
      state = reduce(splashRules, level, state, { type: "move", move: { cell, color }, now: 0 });
    }
    expect(state.phase).toBe("won");
    expect(state.mistakes).toBe(state.board.taps - puzzle.shortest);
    expect(state.mistakes).toBeGreaterThan(0);
  });

  it("draws an area as runs of squares, with its sides only where it ends", () => {
    expect(squares(3, [0, 1, 3])).toBe("M0 0h2v1h-2zM0 1h1v1h-1z");
    expect(outline(2, [0, 1])).not.toContain("M1 0v1");
  });

  it("gives the taps to spare that its tier names", () => {
    const rng = mkRng(5);
    for (const [tier, extra] of [[1, 3], [4, 0]]) {
      let made = null;
      for (let i = 0; i < 40 && !made; i++) made = make({ width: 48, height: 64, colors: 3, shapes: 10, extra: 2, tier }, rng);
      expect(made!.rules.attempts).toBe(made!.puzzle.shortest + extra);
      expect(Math.floor(effort(made!.puzzle, made!.rules)! / 100)).toBe(tier - 1);
    }
  });
});
