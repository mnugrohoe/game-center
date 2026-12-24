// @vitest-environment node
/**
 * Adds one chapter to levels.json. Skipped in a normal test run:
 *   BUILD_LEVELS=1 pnpm exec vitest run games/kings/src/lib/levels.build.test.ts
 * It only appends; released levels are never rewritten.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { planChapter } from "@game-center/puzzle-core/game/plan";
import { getRegionCells, mkRng } from "@game-center/puzzle-core";
import type { StoredLevel } from "./levels";
import { rateKings, type KingsLevelPuzzle, type Rating } from "./reason";
import { makeRegions } from "./regions";

const FILE = join(import.meta.dirname, "levels.json");

type Steps = [min: number, max: number];
interface Wish {
  size: number;
  /** Steps of each way of thinking. No level needs "what if". */
  noRoom: Steps;
  lines: Steps;
  /** Only late chapters ask for it. */
  whatIf?: Steps;
  /** At most this many regions of one cell: each gives a king away. */
  gifts: number;
  /** 0 = the lightest puzzle that fits, 1 = the heaviest. */
  at: number;
  kind?: "bonus" | "boss";
}

const wish = (size: number, noRoom: Steps, lines: Steps, gifts: number, at: number, kind?: Wish["kind"]): Wish =>
  ({ size, noRoom, lines, gifts, at, kind });
const NONE: Steps = [0, 0];
const ANY: Steps = [0, 99];
const stage = (size: number, noRoom: Steps, lines: Steps, gifts: number, whatIf?: Steps) => ({ size, noRoom, lines, gifts, whatIf });

/** One plan per chapter, of any length. Levels are chosen by the thinking they need, not only by how long they are. */
const PLANS: Wish[][] = [
  [
    // One cell left, and a region in one line.
    wish(5, NONE, NONE, 2, 0), wish(5, NONE, NONE, 1, 0.2), wish(5, NONE, NONE, 1, 0.5), wish(5, NONE, NONE, 0, 0.5),
    // No room for another.
    wish(6, [1, 1], NONE, 1, 0), wish(6, [1, 1], NONE, 1, 0.5), wish(6, [2, 2], NONE, 1, 0.3), wish(6, [2, 3], NONE, 0, 0.3), wish(6, [3, 4], NONE, 0, 0.5),
    // Two regions in two lines.
    wish(7, [0, 1], [1, 1], 1, 0), wish(7, [1, 2], [1, 1], 1, 0.3), wish(7, [2, 3], [1, 1], 1, 0.4), wish(7, [1, 3], [1, 1], 0, 0.4), wish(7, [2, 4], [2, 2], 0, 0.5),
    wish(6, [1, 1], NONE, 1, 0.3, "bonus"),
    wish(8, [1, 2], [1, 1], 1, 0.2), wish(8, [2, 3], [1, 1], 0, 0.4), wish(8, [2, 4], [2, 2], 0, 0.4), wish(8, ANY, [2, 3], 0, 0.7), wish(8, [2, 4], [1, 2], 0, 0.5, "boss"),
  ],
  // From chapter 2 on: `planChapter(stages, bonus, boss)`.
  planChapter([[stage(6, [1, 2], NONE, 0), 4], [stage(7, [0, 2], [1, 1], 1), 5], [stage(7, [2, 4], [1, 2], 0), 5]], stage(5, NONE, NONE, 1), stage(8, [1, 4], [1, 2], 0)),
  planChapter([[stage(6, [2, 4], NONE, 0), 4], [stage(7, [1, 3], [1, 2], 0), 4]], stage(6, [1, 1], NONE, 1), stage(8, [2, 5], [1, 2], 0)),
  planChapter([[stage(7, [1, 4], [2, 3], 0), 5], [stage(8, [1, 3], [1, 2], 1), 6], [stage(8, [3, 6], [1, 3], 0), 5], [stage(8, ANY, [2, 3], 0), 6]], stage(6, [1, 2], NONE, 1), stage(8, [3, 7], [2, 3], 0)),
  planChapter([[stage(7, ANY, [2, 4], 0), 4], [stage(8, ANY, [1, 1], 0), 3], [stage(8, ANY, ANY, 0, [1, 1]), 3]], stage(6, [1, 1], NONE, 1), stage(8, ANY, [1, 4], 0, [1, 3])),
  planChapter([[stage(7, ANY, ANY, 0, [1, 1]), 4], [stage(8, [2, 7], [2, 4], 0), 6], [stage(8, ANY, ANY, 0, [1, 2]), 6]], stage(5, NONE, NONE, 0), stage(8, ANY, [2, 5], 0, [1, 3])),
];
const POOL: Record<number, number> = { 5: 1500, 6: 3000, 7: 6000, 8: 9000 };
/** The boss gives this many times the estimated solving time. */
const BOSS_TIME = 1.75;

const within = (n: number, [min, max]: Steps): boolean => n >= min && n <= max;

it.skipIf(!process.env.BUILD_LEVELS)("builds the next chapter", { timeout: 600_000 }, () => {
  const stored = JSON.parse(readFileSync(FILE, "utf8")) as StoredLevel[][];
  const chapter = stored.length;
  const released = stored.flat().length;
  const plan = PLANS[chapter];
  expect(plan, "add a plan for the next chapter first").toBeDefined();

  const seen = new Set(stored.flat().map((level) => level.regions.join()));
  const pool: { puzzle: KingsLevelPuzzle; rating: Rating; gifts: number }[] = [];
  for (const size of new Set(plan.map((level) => level.size))) {
    const rng = mkRng(1_000_000 * (chapter + 1) + size);
    for (let i = 0; i < POOL[size]; i++) {
      const puzzle = makeRegions(size, rng);
      const key = puzzle?.regions.map((row) => row.join("")).join();
      if (!puzzle || !key || seen.has(key)) continue;
      seen.add(key);
      const rating = rateKings(puzzle);
      const gifts = puzzle.regions.filter((_, id) => getRegionCells(puzzle.regions, id).length === 1).length;
      if (rating && rating.steps.free === 0) pool.push({ puzzle, rating, gifts });
    }
  }
  pool.sort((a, b) => a.rating.effort - b.rating.effort);

  const added = plan.map(({ size, noRoom, lines, whatIf = NONE, gifts, at, kind = "normal" }, i): StoredLevel => {
    const fits = pool.filter(
      (one) =>
        one.puzzle.size === size && one.gifts <= gifts && within(one.rating.steps.whatIf, whatIf) &&
        within(one.rating.steps.noRoom, noRoom) && within(one.rating.steps.lines, lines),
    );
    expect(fits.length, `puzzles for level ${i + 1}`).toBeGreaterThan(5);
    const best = fits[Math.round((fits.length - 1) * at)];
    pool.splice(pool.indexOf(best), 1); // never the same puzzle twice
    const { par, effort } = best.rating;
    return {
      id: `kings-${String(released + i + 1).padStart(3, "0")}`,
      kind,
      ...(kind === "boss" && { timeLimit: Math.ceil((par * BOSS_TIME) / 10) * 10 }),
      par,
      effort,
      regions: best.puzzle.regions.map((row) => row.join("")),
    };
  });
  const chapters = [...stored, added].map(
    (levels) => `  [\n${levels.map((level) => `    ${JSON.stringify(level)}`).join(",\n")}\n  ]`,
  );
  writeFileSync(FILE, `[\n${chapters.join(",\n")}\n]\n`);
});
