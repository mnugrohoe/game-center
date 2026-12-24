// @vitest-environment node
/**
 * Adds one chapter to levels.json. Skipped in a normal test run:
 *   BUILD_LEVELS=1 pnpm exec vitest run games/orbit/src/lib/levels.build.test.ts
 * It only appends; to make levels again, take them out of levels.json first.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { planChapter } from "@game-center/puzzle-core/game/plan";
import { ORBIT_TIERS } from "./difficulty";
import { generateOrbitBoard } from "./generator";
import { encodePuzzle, type StoredLevel } from "./levels";
import { rateOrbit, type OrbitLevelPuzzle, type Rating } from "./reason";

const FILE = join(import.meta.dirname, "levels.json");

type Steps = [min: number, max: number];
interface Wish {
  size: number;
  /** Steps that need counting, and steps that need a whole line. The rest is about neighbours. */
  count: Steps;
  line: Steps;
  /** Only late chapters ask for it. */
  whatIf?: Steps;
  /** 0 = the lightest puzzle that fits, 1 = the heaviest. */
  at: number;
  kind?: "bonus" | "boss";
}

const wish = (size: number, count: Steps, line: Steps, at: number, kind?: Wish["kind"]): Wish => ({ size, count, line, at, kind });
const NONE: Steps = [0, 0];
const ANY: Steps = [0, 99];
const stage = (size: number, count: Steps, line: Steps, whatIf?: Steps) => ({ size, count, line, whatIf });

/** One plan per chapter, of any length. Levels are chosen by the thinking they need, not only by how long they are. */
const PLANS: Wish[][] = [
  [
    // Neighbours only: pairs, sandwiches, and links.
    wish(4, NONE, NONE, 0), wish(4, NONE, NONE, 0.3), wish(4, NONE, NONE, 0.6), wish(4, NONE, NONE, 0.9),
    // Counting.
    wish(4, [1, 1], NONE, 0.2), wish(6, [1, 2], NONE, 0.1), wish(4, [2, 4], NONE, 0.6), wish(6, [3, 4], NONE, 0.3), wish(6, [4, 7], NONE, 0.7),
    // Looking at a whole line.
    wish(6, ANY, [1, 1], 0), wish(6, ANY, [1, 1], 0.3), wish(6, ANY, [2, 2], 0.3), wish(6, ANY, [1, 1], 0.5), wish(6, ANY, [2, 3], 0.6),
    wish(4, [1, 2], NONE, 0.4, "bonus"),
    wish(6, ANY, [2, 2], 0.5), wish(6, ANY, [3, 3], 0.6), wish(6, ANY, [2, 2], 0.7), wish(6, ANY, [4, 6], 0.7), wish(6, ANY, [3, 3], 0.4, "boss"),
  ],
  // From chapter 2 on: `planChapter(stages, bonus, boss)`.
  planChapter([[stage(6, [2, 5], NONE), 4], [stage(6, ANY, [1, 2]), 4], [stage(6, ANY, [2, 4]), 4]], stage(4, [1, 2], NONE), stage(6, ANY, [3, 5])),
  planChapter([[stage(6, ANY, [1, 2]), 5], [stage(6, ANY, [2, 4]), 5], [stage(8, [3, 12], NONE), 5], [stage(8, ANY, [1, 2]), 5]], stage(4, NONE, NONE), stage(8, ANY, [2, 5])),
  planChapter([[stage(6, ANY, [3, 6]), 5], [stage(8, ANY, [2, 4]), 5]], stage(4, [1, 3], NONE), stage(8, ANY, [3, 7])),
  planChapter([[stage(8, ANY, [1, 3]), 5], [stage(6, ANY, ANY, [1, 2]), 5], [stage(8, ANY, [3, 6]), 6]], stage(4, [2, 4], NONE), stage(8, ANY, [3, 12])),
  planChapter([[stage(8, ANY, [2, 6]), 4], [stage(6, ANY, ANY, [1, 3]), 4], [stage(8, ANY, [2, 5]), 4]], stage(6, [1, 2], NONE), stage(8, ANY, [3, 12])),
];
const POOL_PER_SHAPE = 200;
/** The boss gives this many times the estimated solving time. */
const BOSS_TIME = 1.75;

/** Board size, filled cells, links. */
function shapes(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const filled of [3, 4, 5, 6, 7]) for (const links of [2, 3, 4]) out.push([4, filled, links]);
  for (const filled of [6, 8, 10, 12, 14, 16, 18, 20, 22]) for (const links of [4, 6, 8, 10]) out.push([6, filled, links]);
  for (const filled of [20, 24, 28, 32, 36, 40]) for (const links of [8, 12, 16]) out.push([8, filled, links]);
  return out;
}

const within = (n: number, [min, max]: Steps): boolean => n >= min && n <= max;

it.skipIf(!process.env.BUILD_LEVELS)("builds the next chapter", { timeout: 600_000 }, () => {
  const stored = JSON.parse(readFileSync(FILE, "utf8")) as StoredLevel[][];
  const chapter = stored.length;
  const released = stored.flat().length;
  const plan = PLANS[chapter];
  expect(plan, "add a plan for the next chapter first").toBeDefined();

  const pool: { puzzle: OrbitLevelPuzzle; rating: Rating }[] = [];
  shapes().forEach(([gridSize, targetInitCount, targetLinksCount], shape) => {
    for (let i = 0; i < POOL_PER_SHAPE; i++) {
      const seed = 1_000_000 * (chapter + 1) + shape * 1000 + i;
      const made = generateOrbitBoard({ gridSize, targetInitCount, targetLinksCount, seed, tier: ORBIT_TIERS[0] });
      if (!made) continue;
      const puzzle = { size: made.size, grid: made.puzzle, constraints: made.constraints };
      const rating = rateOrbit(puzzle);
      if (rating) pool.push({ puzzle, rating });
    }
  });
  pool.sort((a, b) => a.rating.effort - b.rating.effort);

  const added = plan.map(({ size, count, line, whatIf = NONE, at, kind = "normal" }, i): StoredLevel => {
    const fits = pool.filter(
      ({ puzzle, rating: { steps } }) =>
        puzzle.size === size && steps.free === 0 && within(steps.whatIf, whatIf) && within(steps.count, count) && within(steps.line, line),
    );
    expect(fits.length, `puzzles for level ${i + 1}`).toBeGreaterThan(5);
    const best = fits[Math.round((fits.length - 1) * at)];
    pool.splice(pool.indexOf(best), 1); // never the same puzzle twice
    const n = released + i + 1;
    const { par, effort } = best.rating;
    return {
      id: `orbit-${String(n).padStart(3, "0")}`,
      kind,
      ...(kind === "boss" && { timeLimit: Math.ceil((par * BOSS_TIME) / 10) * 10 }),
      par,
      effort,
      ...encodePuzzle(best.puzzle),
    };
  });
  const chapters = [...stored, added].map(
    (levels) => `  [\n${levels.map((level) => `    ${JSON.stringify(level)}`).join(",\n")}\n  ]`,
  );
  writeFileSync(FILE, `[\n${chapters.join(",\n")}\n]\n`);
});
