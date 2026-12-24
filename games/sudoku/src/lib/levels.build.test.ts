// @vitest-environment node
/**
 * Adds one chapter to levels.json. Skipped in a normal test run:
 *   BUILD_LEVELS=1 pnpm exec vitest run games/sudoku/src/lib/levels.build.test.ts
 * It only appends; released levels are never rewritten.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { makeSudoku } from "./generator";
import type { Size } from "./grid";
import type { StoredLevel } from "./levels";
import { rateSudoku, type Rating, type SudokuLevelPuzzle } from "./reason";
import { TECHNIQUES } from "./techniques";

const FILE = join(import.meta.dirname, "levels.json");

interface Wish {
  size: Size;
  givens: [min: number, max: number];
  /** The heaviest technique the level may need. */
  upTo: string;
  /** 0 = the lightest puzzle that fits, 1 = the heaviest. */
  at: number;
  kind?: "bonus" | "boss";
}

const wish = (size: Size, min: number, max: number, at: number, kind?: Wish["kind"]): Wish =>
  ({ size, givens: [min, max], upTo: "nakedSingle", at, kind });

/** One plan per chapter, of any length. */
const PLANS: Wish[][] = [
  [
    // 4×4: what one box, row, or column still misses.
    wish(4, 9, 10, 0), wish(4, 8, 8, 0.3), wish(4, 6, 7, 0.5), wish(4, 5, 6, 0.8),
    // 6×6.
    wish(6, 22, 24, 0.2), wish(6, 20, 22, 0.3), wish(6, 18, 20, 0.3), wish(6, 17, 19, 0.4), wish(6, 16, 17, 0.4), wish(6, 14, 16, 0.5),
    wish(6, 16, 18, 0.2, "bonus"), wish(6, 12, 15, 0.8),
    // 9×9 with many digits given.
    wish(9, 46, 48, 0.2), wish(9, 44, 46, 0.3), wish(9, 42, 44, 0.4), wish(9, 40, 42, 0.4), wish(9, 38, 40, 0.5), wish(9, 36, 38, 0.5), wish(9, 34, 36, 0.6),
    wish(9, 28, 32, 0.8, "boss"),
  ],
];
/** The boss gives this many times the estimated solving time. */
const BOSS_TIME = 1.75;

it.skipIf(!process.env.BUILD_LEVELS)("builds the next chapter", { timeout: 600_000 }, () => {
  const stored = JSON.parse(readFileSync(FILE, "utf8")) as StoredLevel[][];
  const chapter = stored.length;
  const released = stored.flat().length;
  const plan = PLANS[chapter];
  expect(plan, "add a plan for the next chapter first").toBeDefined();

  const seen = new Set(stored.flat().map((level) => level.cells));
  const added = plan.map(({ size, givens: [min, max], upTo, at, kind = "normal" }, i): StoredLevel => {
    const limit = TECHNIQUES.findIndex((technique) => technique.id === upTo) + 1;
    const rng = mkRng(1_000_000 * (chapter + 1) + i);
    const fits: { puzzle: SudokuLevelPuzzle; rating: Rating }[] = [];
    for (let n = 0; n < 3000 && fits.length < 40; n++) {
      const puzzle = makeSudoku(size, min + Math.floor(rng() * (max - min + 1)), rng)!;
      const given = puzzle.givens.filter(Boolean).length;
      if (given < min || given > max || seen.has(puzzle.givens.join(""))) continue;
      const rating = rateSudoku(puzzle, limit);
      if (rating) fits.push({ puzzle, rating });
    }
    expect(fits.length, `puzzles for level ${i + 1}`).toBeGreaterThan(5);
    fits.sort((a, b) => a.rating.effort - b.rating.effort);
    const { puzzle, rating } = fits[Math.round((fits.length - 1) * at)];
    const cells = puzzle.givens.join("");
    seen.add(cells);
    const { par, effort } = rating;
    return {
      id: `sudoku-${String(released + i + 1).padStart(3, "0")}`,
      kind,
      ...(kind === "boss" && { timeLimit: Math.ceil((par * BOSS_TIME) / 10) * 10 }),
      par,
      effort,
      cells,
    };
  });
  const chapters = [...stored, added].map(
    (levels) => `  [\n${levels.map((level) => `    ${JSON.stringify(level)}`).join(",\n")}\n  ]`,
  );
  writeFileSync(FILE, `[\n${chapters.join(",\n")}\n]\n`);
});
