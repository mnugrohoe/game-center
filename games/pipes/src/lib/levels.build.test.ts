// @vitest-environment node
/**
 * Adds one chapter to levels.json. Skipped in a normal test run:
 *   BUILD_LEVELS=1 pnpm exec vitest run games/pipes/src/lib/levels.build.test.ts
 * It only appends; to make levels again, take them out of levels.json first.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { makeBoard } from "./boards";
import type { StoredLevel } from "./levels";
import type { PipesPuzzle } from "./pipes";
import { hardestWay, ratePipes, type Rating, type Way } from "./reason";

const FILE = join(import.meta.dirname, "levels.json");

interface Wish {
  width: number;
  height: number;
  /** The hardest way of thinking the level needs; it needs that way at least once. */
  hardest: Way;
  /** 0 = the lightest board that fits, 1 = the heaviest. */
  at: number;
  kind?: "bonus" | "boss";
}

const wish = (width: number, height: number, hardest: Way, at: number, kind?: Wish["kind"]): Wish => ({ width, height, hardest, at, kind });

/** One plan per chapter, of any length. */
const PLANS: Wish[][] = [
  [
    // The border, and what the pieces beside already tell.
    wish(4, 4, "beside", 0.1), wish(4, 4, "beside", 0.4), wish(4, 4, "beside", 0.8),
    // Two dead ends cannot face each other.
    wish(5, 5, "ends", 0.1), wish(5, 5, "ends", 0.4), wish(5, 5, "ends", 0.7),
    // No loops.
    wish(5, 5, "loop", 0.2), wish(5, 5, "loop", 0.6), wish(5, 6, "loop", 0.4), wish(6, 6, "loop", 0.3), wish(6, 6, "loop", 0.6),
    wish(5, 5, "beside", 0.5, "bonus"),
    // No group may be cut off.
    wish(5, 5, "cut", 0.2), wish(5, 6, "cut", 0.3), wish(6, 6, "cut", 0.4), wish(6, 7, "cut", 0.3),
    wish(6, 7, "cut", 0.7), wish(7, 7, "cut", 0.4), wish(7, 7, "cut", 0.7),
    wish(7, 8, "cut", 0.7, "boss"),
  ],
];
const POOL = 400;
/** The boss gives this many times the estimated solving time. */
const BOSS_TIME = 1.75;

it.skipIf(!process.env.BUILD_LEVELS)("builds the next chapter", { timeout: 1_200_000 }, () => {
  const stored = JSON.parse(readFileSync(FILE, "utf8")) as StoredLevel[][];
  const chapter = stored.length;
  const released = stored.flat().length;
  const plan = PLANS[chapter];
  expect(plan, "add a plan for the next chapter first").toBeDefined();

  const keyOf = ({ pieces }: PipesPuzzle) => pieces.join();
  const seen = new Set(stored.flat().map(keyOf));
  const pools = new Map<string, { puzzle: PipesPuzzle; rating: Rating }[]>();
  const poolOf = (width: number, height: number, hardest: Way) => {
    const key = `${width}-${height}-${hardest}`;
    if (!pools.has(key)) {
      const rng = mkRng(1_000_000 * (chapter + 1) + 1000 * width + 100 * height + hardest.length);
      const made: { puzzle: PipesPuzzle; rating: Rating }[] = [];
      for (let tries = 0; tries < 200_000 && made.length < POOL; tries++) {
        const puzzle = makeBoard(width, height, rng);
        const rating = puzzle && ratePipes(puzzle);
        if (puzzle && rating && hardestWay(rating) === hardest) made.push({ puzzle, rating });
        if (tries > 5000 && made.length > 20) break;
      }
      pools.set(key, made.sort((a, b) => a.rating.effort - b.rating.effort));
    }
    return pools.get(key)!;
  };

  const added = plan.map(({ width, height, hardest, at, kind = "normal" }, i): StoredLevel => {
    const fits = poolOf(width, height, hardest).filter(({ puzzle }) => !seen.has(keyOf(puzzle)));
    expect(fits.length, `boards for level ${i + 1}`).toBeGreaterThan(5);
    const { puzzle, rating } = fits[Math.round((fits.length - 1) * at)];
    seen.add(keyOf(puzzle)); // never the same board twice
    return {
      id: `pipes-${String(released + i + 1).padStart(3, "0")}`,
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
