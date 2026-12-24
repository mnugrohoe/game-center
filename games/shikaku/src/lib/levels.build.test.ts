// @vitest-environment node
/**
 * Adds one chapter to levels.json. Skipped in a normal test run:
 *   BUILD_LEVELS=1 pnpm exec vitest run games/shikaku/src/lib/levels.build.test.ts
 * It only appends; released levels are never rewritten.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { planChapter } from "@game-center/puzzle-core/game/plan";
import { mkRng } from "@game-center/puzzle-core";
import type { StoredLevel } from "./levels";
import { makePuzzle } from "./tiles";

const FILE = join(import.meta.dirname, "levels.json");

type Steps = [min: number, max: number];
interface Wish {
  width: number;
  height: number;
  /** Steps of each way of thinking. No level needs "what if". */
  reach: Steps;
  shared: Steps;
  noRoom: Steps;
  /** Only late chapters ask for it. */
  whatIf?: Steps;
  /** 0 = the lightest puzzle that fits, 1 = the heaviest. */
  at: number;
  kind?: "bonus" | "boss";
}

const wish = (size: string, reach: Steps, shared: Steps, noRoom: Steps, at: number, kind?: Wish["kind"]): Wish => {
  const [width, height] = size.split("x").map(Number);
  return { width, height, reach, shared, noRoom, at, kind };
};
const NONE: Steps = [0, 0];
const ANY: Steps = [0, 99];
const stage = (size: string, reach: Steps, shared: Steps, noRoom: Steps, whatIf?: Steps) => {
  const [width, height] = size.split("x").map(Number);
  return { width, height, reach, shared, noRoom, whatIf };
};

/** One plan per chapter, of any length. Levels are chosen by the thinking they need, not only by how large they are. */
const PLANS: Wish[][] = [
  [
    // A number that fits in one rectangle only.
    wish("5x5", NONE, NONE, NONE, 0), wish("5x5", NONE, NONE, NONE, 0.3), wish("5x5", NONE, NONE, NONE, 0.6), wish("5x5", NONE, NONE, NONE, 0.9),
    // A cell that one number only can reach.
    wish("6x6", [1, 1], NONE, NONE, 0.2), wish("6x6", [1, 1], NONE, NONE, 0.6), wish("6x6", [2, 2], NONE, NONE, 0.4), wish("6x6", [2, 3], NONE, NONE, 0.5), wish("6x6", [3, 4], NONE, NONE, 0.6),
    // Cells every rectangle of a number covers, from the end of this part.
    wish("7x7", [1, 3], NONE, NONE, 0.3), wish("7x7", [3, 4], NONE, NONE, 0.4), wish("7x7", [4, 5], NONE, NONE, 0.5), wish("8x8", [2, 4], [1, 1], NONE, 0.2), wish("8x8", [3, 5], [1, 1], NONE, 0.5),
    wish("6x6", [0, 1], NONE, NONE, 0.5, "bonus"),
    // No room for another.
    wish("8x10", [4, 10], [1, 2], NONE, 0.4), wish("8x10", [4, 12], [0, 2], [1, 2], 0.3), wish("9x11", [6, 14], [1, 3], NONE, 0.5), wish("9x11", [8, 18], [1, 3], [1, 3], 0.4),
    wish("10x12", [10, 22], [1, 4], [1, 3], 0.5, "boss"),
  ],
  // From chapter 2 on: `planChapter(stages, bonus, boss)`.
  planChapter([[stage("7x7", [2, 5], NONE, NONE), 4], [stage("8x8", [2, 6], [1, 1], NONE), 4], [stage("8x10", [4, 10], [0, 2], NONE), 4]], stage("5x5", NONE, NONE, NONE), stage("9x11", [6, 16], [1, 3], [1, 2])),
  planChapter([[stage("8x8", ANY, [1, 2], NONE), 6], [stage("8x10", ANY, [0, 2], [1, 2]), 6], [stage("9x9", ANY, [1, 3], NONE), 5], [stage("9x11", ANY, [1, 3], [1, 3]), 5]], stage("6x6", [1, 2], NONE, NONE), stage("10x12", ANY, [1, 4], [1, 3])),
  planChapter([[stage("8x8", ANY, ANY, [1, 3]), 5], [stage("9x11", ANY, [1, 4], [1, 3]), 5]], stage("7x7", [2, 4], NONE, NONE), stage("10x12", ANY, ANY, [2, 4])),
  planChapter([[stage("8x10", ANY, ANY, [1, 3]), 5], [stage("9x11", ANY, ANY, [2, 5]), 6], [stage("10x12", ANY, [1, 4], NONE), 5]], stage("6x6", ANY, NONE, NONE), stage("10x12", ANY, ANY, [2, 5])),
  planChapter([[stage("10x12", ANY, ANY, [1, 3]), 5], [stage("10x12", ANY, ANY, [2, 6]), 5]], stage("7x7", ANY, NONE, NONE), stage("10x12", ANY, ANY, [3, 9])),
];
const POOL = 4000;
/** Later chapters ask for many sizes, so fewer boards of each. */
const LATER_POOL = 2000;
/** The boss gives this many times the estimated solving time. */
const BOSS_TIME = 1.75;

const within = (n: number, [min, max]: Steps): boolean => n >= min && n <= max;

it.skipIf(!process.env.BUILD_LEVELS)("builds the next chapter", { timeout: 1_200_000 }, () => {
  const stored = JSON.parse(readFileSync(FILE, "utf8")) as StoredLevel[][];
  const chapter = stored.length;
  const released = stored.flat().length;
  const plan = PLANS[chapter];
  expect(plan, "add a plan for the next chapter first").toBeDefined();

  const seen = new Set(stored.flat().map((level) => JSON.stringify(level.clues)));
  const pool: NonNullable<ReturnType<typeof makePuzzle>>[] = [];
  for (const size of new Set(plan.map(({ width, height }) => `${width}x${height}`))) {
    const [width, height] = size.split("x").map(Number);
    const rng = mkRng(1_000_000 * (chapter + 1) + 100 * width + height);
    for (let i = 0; i < (chapter === 0 ? POOL : LATER_POOL); i++) {
      const made = makePuzzle(width, height, rng);
      if (made) pool.push(made);
    }
  }
  pool.sort((a, b) => a.rating.effort - b.rating.effort);

  const added = plan.map(({ width, height, reach, shared, noRoom, whatIf = NONE, at, kind = "normal" }, i): StoredLevel => {
    const fits = pool.filter(
      ({ puzzle, rating }) =>
        puzzle.width === width && puzzle.height === height && !seen.has(JSON.stringify(numbersOf(puzzle))) &&
        within(rating.steps.whatIf, whatIf) && within(rating.steps.reach, reach) && within(rating.steps.shared, shared) && within(rating.steps.noRoom, noRoom),
    );
    expect(fits.length, `puzzles for level ${i + 1}`).toBeGreaterThan(5);
    const { puzzle, rating } = fits[Math.round((fits.length - 1) * at)];
    const clues = numbersOf(puzzle);
    seen.add(JSON.stringify(clues)); // never the same puzzle twice
    return {
      id: `shikaku-${String(released + i + 1).padStart(3, "0")}`,
      kind,
      ...(kind === "boss" && { timeLimit: Math.ceil((rating.par * BOSS_TIME) / 10) * 10 }),
      par: rating.par,
      effort: rating.effort,
      width,
      height,
      clues,
    };
  });
  const chapters = [...stored, added].map(
    (levels) => `  [\n${levels.map((level) => `    ${JSON.stringify(level)}`).join(",\n")}\n  ]`,
  );
  writeFileSync(FILE, `[\n${chapters.join(",\n")}\n]\n`);
});

/** Already in reading order, so the file does not show how the board was laid. */
function numbersOf({ clues }: { clues: { x: number; y: number; area: number }[] }): number[][] {
  return clues.map(({ x, y, area }) => [x, y, area]);
}
