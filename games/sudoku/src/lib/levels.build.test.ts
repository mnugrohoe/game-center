// @vitest-environment node
/**
 * Adds one chapter to levels.json. Skipped in a normal test run:
 *   BUILD_LEVELS=1 pnpm exec vitest run games/sudoku/src/lib/levels.build.test.ts
 * It only appends; to make levels again, take them out of levels.json first.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { puzzleOf, storedOf, type StoredLevel } from "./levels";
import { pickPuzzles, type Recipe } from "./recipes";

const FILE = join(import.meta.dirname, "levels.json");

/** One level of a plan: see ../../LEVELS.md for what can be asked. */
interface Wish extends Recipe {
  /** 0 = the lightest puzzle that fits, 1 = the heaviest. */
  at: number;
  kind?: "bonus" | "boss";
}

/**
 * One plan per chapter that is not in levels.json yet, the next one first. A chapter may have any length and ends with
 * its boss. Chapter 1 was made before recipes and is only in levels.json.
 */
const PLANS: Wish[][] = [];
/** The boss gives this many times the estimated solving time. */
const BOSS_TIME = 1.75;

it.skipIf(!process.env.BUILD_LEVELS)("builds the next chapter", { timeout: 600_000 }, () => {
  const stored = JSON.parse(readFileSync(FILE, "utf8")) as StoredLevel[][];
  const released = stored.flat().length;
  const plan = PLANS[0];
  expect(plan, "add a plan for the next chapter first, see LEVELS.md").toBeDefined();

  // The whole puzzle: two boards without a given digit differ only in their rules.
  const same = (level: Parameters<typeof puzzleOf>[0]) => JSON.stringify(storedOf(puzzleOf(level)));
  const seen = new Set(stored.flat().map(same));
  const added = plan.map(({ variant, size, grade, at, kind = "normal" }, i): StoredLevel => {
    const rng = mkRng(1_000_000 * (stored.length + 1) + i);
    const fits = pickPuzzles({ variant, size, grade }, rng, 24, 3000).filter(({ puzzle }) => !seen.has(JSON.stringify(storedOf(puzzle))));
    expect(fits.length, `puzzles for level ${i + 1}: ${variant} ${size}×${size} ${grade}`).toBeGreaterThan(0);
    const { puzzle, rating } = fits[Math.round((fits.length - 1) * at)];
    const kept = storedOf(puzzle);
    seen.add(JSON.stringify(kept));
    const { par, effort } = rating;
    return {
      id: `sudoku-${String(released + i + 1).padStart(3, "0")}`,
      kind,
      ...(kind === "boss" && { timeLimit: Math.ceil((par * BOSS_TIME) / 10) * 10 }),
      par,
      effort,
      ...kept,
    };
  });
  const chapters = [...stored, added].map(
    (levels) => `  [\n${levels.map((level) => `    ${JSON.stringify(level)}`).join(",\n")}\n  ]`,
  );
  writeFileSync(FILE, `[\n${chapters.join(",\n")}\n]\n`);
});
