// @vitest-environment node
/**
 * Adds one chapter to levels.json. Skipped in a normal test run:
 *   BUILD_LEVELS=1 pnpm exec vitest run games/trio/src/lib/levels.build.test.ts
 * It only appends; to make levels again, take them out of levels.json first.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { planChapter } from "@game-center/puzzle-core/game/plan";
import { mkRng, shuffle } from "@game-center/puzzle-core";
import { deck } from "./deck";
import { decodeCard, type StoredLevel } from "./levels";
import { rateTrios } from "./reason";

const FILE = join(import.meta.dirname, "levels.json");

interface Wish {
  cards: number;
  /** 2 = symbol and color, 3 = count as well, 4 = texture as well. */
  features: 2 | 3 | 4;
  target: number;
  /** Trio with three or four differences the bot has to take, at least and at most. */
  hard: [min: number, max: number];
  /** 0 = the lightest board that fits, 1 = the heaviest. */
  at: number;
  kind?: "bonus" | "boss";
}

const wish = (cards: number, features: Wish["features"], target: number, hard: Wish["hard"], at: number, kind?: Wish["kind"]): Wish =>
  ({ cards, features, target, hard, at, kind });

const stage = (cards: number, features: Wish["features"], target: number, hard: Wish["hard"]) => ({ cards, features, target, hard });

/** One plan per chapter, of any length. */
const PLANS: Wish[][] = [
  [
    // Symbol and color.
    wish(6, 2, 1, [0, 0], 0), wish(6, 2, 1, [0, 0], 1), wish(6, 2, 2, [0, 0], 0.3), wish(6, 2, 2, [0, 0], 1),
    // Count as well.
    wish(9, 3, 2, [0, 0], 0.2), wish(9, 3, 2, [0, 0], 0.6), wish(9, 3, 3, [0, 1], 0.3), wish(9, 3, 2, [0, 1], 0.8), wish(9, 3, 3, [1, 1], 0.7),
    // Texture as well.
    wish(9, 4, 2, [0, 0], 0.2), wish(12, 4, 2, [0, 0], 0.3), wish(9, 4, 2, [0, 1], 0.6), wish(12, 4, 3, [0, 1], 0.3), wish(12, 4, 3, [1, 1], 0.6),
    wish(9, 3, 2, [0, 0], 0.4, "bonus"),
    wish(12, 4, 3, [1, 2], 0.6), wish(12, 4, 4, [1, 2], 0.5), wish(12, 4, 3, [2, 2], 0.7), wish(12, 4, 4, [2, 4], 0.8),
    wish(12, 4, 4, [1, 2], 0.6, "boss"),
  ],
  // From chapter 2 on: `planChapter(stages, bonus, boss)`.
  planChapter([[stage(9, 3, 2, [0, 1]), 5], [stage(9, 4, 2, [0, 1]), 5], [stage(12, 4, 3, [0, 1]), 6]], stage(9, 3, 2, [0, 0]), stage(12, 4, 4, [1, 3])),
  planChapter([[stage(9, 4, 3, [1, 2]), 5], [stage(12, 4, 3, [1, 2]), 5]], stage(6, 2, 2, [0, 0]), stage(12, 4, 4, [2, 4])),
  planChapter([[stage(12, 3, 4, [0, 3]), 5], [stage(12, 4, 4, [2, 3]), 6], [stage(12, 4, 3, [0, 1]), 5], [stage(12, 4, 4, [1, 3]), 6]], stage(9, 3, 3, [0, 1]), stage(12, 4, 5, [2, 5])),
  planChapter([[stage(12, 4, 4, [2, 4]), 4], [stage(12, 4, 4, [2, 3]), 4]], stage(6, 3, 2, [0, 0]), stage(12, 4, 5, [2, 5])),
  planChapter([[stage(12, 4, 4, [2, 3]), 4], [stage(12, 4, 5, [3, 5]), 5], [stage(12, 4, 5, [2, 4]), 5]], stage(9, 4, 2, [0, 1]), stage(12, 4, 6, [3, 6])),
];
const POOL = 3000;
/** The boss gives this many times the estimated solving time. */
const BOSS_TIME = 1.75;

it.skipIf(!process.env.BUILD_LEVELS)("builds the next chapter", { timeout: 600_000 }, () => {
  const stored = JSON.parse(readFileSync(FILE, "utf8")) as StoredLevel[][];
  const chapter = stored.length;
  const released = stored.flat().length;
  const plan = PLANS[chapter];
  expect(plan, "add a plan for the next chapter first").toBeDefined();
  const same = (cards: string[]) => [...cards].sort().join();
  const used = new Set(stored.flat().map((level) => same(level.cards)));

  const added = plan.map(({ cards: size, features, target, hard, at, kind = "normal" }, i): StoredLevel => {
    const rng = mkRng(1_000_000 * (chapter + 1) + i);
    const fits = Array.from({ length: POOL }, () => shuffle(deck(features), rng).slice(0, size))
      .filter((cards) => !used.has(same(cards)))
      .flatMap((cards) => {
        const rating = rateTrios({ cards: cards.map(decodeCard) }, target);
        const heavy = rating ? rating.steps[3] + rating.steps[4] : -1;
        return rating && heavy >= hard[0] && heavy <= hard[1] ? [{ cards, rating }] : [];
      })
      .sort((a, b) => a.rating.effort - b.rating.effort);
    expect(fits.length, `boards for level ${i + 1}`).toBeGreaterThan(20);
    const { cards, rating: { par, effort } } = fits[Math.round((fits.length - 1) * at)];
    used.add(same(cards));
    return {
      id: `trio-${String(released + i + 1).padStart(3, "0")}`,
      kind,
      target,
      ...(kind === "boss" && { timeLimit: Math.ceil((par * BOSS_TIME) / 10) * 10 }),
      par,
      effort,
      cards,
    };
  });
  const chapters = [...stored, added].map(
    (levels) => `  [\n${levels.map((level) => `    ${JSON.stringify(level)}`).join(",\n")}\n  ]`,
  );
  writeFileSync(FILE, `[\n${chapters.join(",\n")}\n]\n`);
});
