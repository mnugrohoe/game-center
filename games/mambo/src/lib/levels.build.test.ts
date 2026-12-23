// @vitest-environment node
/**
 * Adds one chapter to levels.json. Skipped in a normal test run:
 *   BUILD_LEVELS=1 pnpm exec vitest run games/mambo/src/lib/levels.build.test.ts
 * It only appends; released levels are never rewritten.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { MAMBO_TIERS } from "./difficulty";
import { generateMamboBoard } from "./generator";
import { CHAPTER_SIZE, encodePuzzle, type StoredLevel } from "./levels";
import { rateMambo, type MamboLevelPuzzle, type Rating } from "./reason";

const FILE = join(import.meta.dirname, "levels.json");

/**
 * Wanted effort per level, 0 = easiest puzzle of the pool, 1 = hardest: waves, never a straight line.
 * Level 15 is the bonus stage, 20 the boss, which is a bit easier because time is limited.
 */
const CURVE = [
  0, 0.05, 0.12, 0.08, 0.18, 0.26, 0.2, 0.32, 0.4, 0.3, 0.44, 0.52, 0.42, 0.58, 0.22, 0.6, 0.72, 0.64, 0.85, 0.7,
];
/** Board size per level: small boards teach, then come back now and then as a breather. */
const SIZE = [4, 4, 4, 4, 4, 6, 4, 6, 6, 4, 6, 6, 6, 6, 4, 6, 6, 6, 6, 6];
const POOL_PER_SHAPE = 60;
/** The boss gives this many times the estimated solving time. */
const BOSS_TIME = 2.5;

/** Board size, filled cells, links. */
function shapes(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const filled of [4, 5, 6, 7]) for (const links of [2, 3, 4]) out.push([4, filled, links]);
  for (const filled of [8, 10, 12, 14, 16, 18, 20, 22]) for (const links of [4, 6, 8, 10]) out.push([6, filled, links]);
  return out;
}

it.skipIf(!process.env.BUILD_LEVELS)("builds the next chapter", { timeout: 600_000 }, () => {
  const stored = JSON.parse(readFileSync(FILE, "utf8")) as StoredLevel[];
  const chapter = stored.length / CHAPTER_SIZE;
  expect(Number.isInteger(chapter)).toBe(true);

  const pool: { puzzle: MamboLevelPuzzle; rating: Rating }[] = [];
  shapes().forEach(([gridSize, targetInitCount, targetLinksCount], shape) => {
    for (let i = 0; i < POOL_PER_SHAPE; i++) {
      const seed = 1_000_000 * (chapter + 1) + shape * 1000 + i;
      const made = generateMamboBoard({ gridSize, targetInitCount, targetLinksCount, seed, tier: MAMBO_TIERS[0] });
      if (!made) continue;
      const puzzle = { size: made.size, grid: made.puzzle, constraints: made.constraints };
      const rating = rateMambo(puzzle);
      if (rating) pool.push({ puzzle, rating });
    }
  });
  pool.sort((a, b) => a.rating.effort - b.rating.effort);
  const low = Math.log(pool[0].rating.effort);
  const high = Math.log(pool[Math.floor(pool.length * 0.98)].rating.effort);

  const added = CURVE.map((want, i): StoredLevel => {
    const target = Math.exp(low + (high - low) * want);
    const best = pool.filter((p) => p.puzzle.size === SIZE[i]).reduce((a, b) =>
      Math.abs(b.rating.effort - target) < Math.abs(a.rating.effort - target) ? b : a,
    );
    pool.splice(pool.indexOf(best), 1); // never the same puzzle twice
    const n = stored.length + i + 1;
    const kind = i === CHAPTER_SIZE - 1 ? "boss" : i === 14 ? "bonus" : "normal";
    const { par, effort } = best.rating;
    return {
      id: `mambo-${String(n).padStart(3, "0")}`,
      kind,
      ...(kind === "boss" && { timeLimit: Math.ceil((par * BOSS_TIME) / 30) * 30 }),
      par,
      effort,
      ...encodePuzzle(best.puzzle),
    };
  });
  const lines = [...stored, ...added].map((level) => `  ${JSON.stringify(level)}`);
  writeFileSync(FILE, `[\n${lines.join(",\n")}\n]\n`);
});
