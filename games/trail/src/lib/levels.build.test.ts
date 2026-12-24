// @vitest-environment node
/**
 * Adds one chapter to levels.json. Skipped in a normal test run:
 *   BUILD_LEVELS=1 pnpm exec vitest run games/trail/src/lib/levels.build.test.ts
 * It only appends; to make levels again, take them out of levels.json first.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { planChapter } from "@game-center/puzzle-core/game/plan";
import { mkRng } from "@game-center/puzzle-core";
import { makeBoard, type Mode } from "./boards";
import type { StoredLevel } from "./levels";
import { rateTrail, type Rating, type TrailLevelPuzzle } from "./reason";

const FILE = join(import.meta.dirname, "levels.json");

interface Wish {
  size: number;
  mode: Mode;
  /** The hardest way of thinking the level needs; it needs that way at least once. */
  hardest: "two" | "loop" | "order";
  /** 0 = the lightest board that fits, 1 = the heaviest. */
  at: number;
  kind?: "bonus" | "boss";
}

const wish = (size: number, mode: Mode, hardest: Wish["hardest"], at: number, kind?: Wish["kind"]): Wish => ({ size, mode, hardest, at, kind });

const stage = (size: number, mode: Mode, hardest: Wish["hardest"]) => ({ size, mode, hardest });

/** One plan per chapter, of any length. Levels are chosen by the thinking they need, not only by how large they are. */
const PLANS: Wish[][] = [
  [
    // A cell with only two open sides.
    wish(4, "walls", "two", 0.1), wish(4, "walls", "two", 0.5), wish(4, "walls", "two", 0.9),
    // A link that would close a loop.
    wish(5, "walls", "loop", 0.1), wish(5, "walls", "loop", 0.4), wish(5, "walls", "loop", 0.7),
    // Numbers that must stay in order.
    wish(5, "numbers", "order", 0.1), wish(5, "numbers", "order", 0.4), wish(5, "numbers", "order", 0.7), wish(6, "numbers", "order", 0.3), wish(6, "numbers", "order", 0.6),
    // Numbers and walls.
    wish(6, "both", "order", 0.4), wish(6, "both", "order", 0.7), wish(7, "both", "order", 0.3),
    wish(5, "walls", "loop", 0.3, "bonus"),
    // Longer.
    wish(7, "both", "order", 0.5), wish(7, "both", "order", 0.7), wish(8, "both", "order", 0.3), wish(8, "both", "order", 0.5),
    wish(8, "both", "order", 0.7, "boss"),
  ],
  // From chapter 2 on: `planChapter(stages, bonus, boss)`.
  planChapter([[stage(5, "walls", "loop"), 3], [stage(6, "walls", "loop"), 4], [stage(5, "numbers", "order"), 3]], stage(5, "walls", "two"), stage(6, "numbers", "order")),
  planChapter([[stage(6, "numbers", "order"), 6], [stage(7, "walls", "loop"), 5], [stage(6, "both", "order"), 5]], stage(5, "walls", "loop"), stage(7, "both", "order")),
  planChapter([[stage(6, "numbers", "order"), 4], [stage(7, "both", "order"), 4]], stage(6, "walls", "loop"), stage(8, "both", "order")),
  planChapter([[stage(7, "both", "order"), 6], [stage(8, "walls", "loop"), 5], [stage(7, "numbers", "order"), 5], [stage(8, "both", "order"), 6]], stage(5, "numbers", "order"), stage(8, "numbers", "order")),
  planChapter([[stage(8, "both", "order"), 5], [stage(7, "numbers", "order"), 4], [stage(8, "numbers", "order"), 5]], stage(6, "walls", "loop"), stage(8, "numbers", "order")),
];
const POOL = 600;
/** The boss gives this many times the estimated solving time. */
const BOSS_TIME = 1.75;

const hardestOf = ({ steps }: Rating) => (steps.order > 0 ? "order" : steps.loop > 0 ? "loop" : "two");
/** A board of numbers and walls must show both. */
const shows = (puzzle: TrailLevelPuzzle, mode: Mode) => mode !== "both" || (puzzle.numbers.length > 2 && puzzle.walls.length > 1);

it.skipIf(!process.env.BUILD_LEVELS)("builds the next chapter", { timeout: 1_200_000 }, () => {
  const stored = JSON.parse(readFileSync(FILE, "utf8")) as StoredLevel[][];
  const chapter = stored.length;
  const released = stored.flat().length;
  const plan = PLANS[chapter];
  expect(plan, "add a plan for the next chapter first").toBeDefined();

  const keyOf = ({ numbers, walls }: TrailLevelPuzzle) => JSON.stringify([numbers, walls]);
  const seen = new Set(stored.flat().map(keyOf));
  const pools = new Map<string, { puzzle: TrailLevelPuzzle; rating: Rating }[]>();
  const poolOf = (size: number, mode: Mode) => {
    const key = `${size}-${mode}`;
    if (!pools.has(key)) {
      const rng = mkRng(1_000_000 * (chapter + 1) + 100 * size + mode.length);
      const made = Array.from({ length: POOL }, () => makeBoard(size, size, mode, rng))
        .flatMap((puzzle) => (puzzle ? [{ puzzle, rating: rateTrail(puzzle)! }] : []))
        .sort((a, b) => a.rating.effort - b.rating.effort);
      pools.set(key, made);
    }
    return pools.get(key)!;
  };

  const added = plan.map(({ size, mode, hardest, at, kind = "normal" }, i): StoredLevel => {
    const fits = poolOf(size, mode).filter(
      ({ puzzle, rating }) => !seen.has(keyOf(puzzle)) && hardestOf(rating) === hardest && shows(puzzle, mode),
    );
    expect(fits.length, `boards for level ${i + 1}`).toBeGreaterThan(5);
    const { puzzle, rating } = fits[Math.round((fits.length - 1) * at)];
    seen.add(keyOf(puzzle)); // never the same board twice
    return {
      id: `trail-${String(released + i + 1).padStart(3, "0")}`,
      kind,
      ...(kind === "boss" && { timeLimit: Math.ceil((rating.par * BOSS_TIME) / 10) * 10 }),
      par: rating.par,
      effort: rating.effort,
      ...puzzle,
    };
  });
  const chapters = [...stored, added].map(
    (levels) => `  [\n${levels.map((level) => `    ${JSON.stringify(level)}`).join(",\n")}\n  ]`,
  );
  writeFileSync(FILE, `[\n${chapters.join(",\n")}\n]\n`);
});
