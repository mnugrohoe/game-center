// @vitest-environment node
/**
 * Adds one chapter to levels.json. Skipped in a normal test run:
 *   BUILD_LEVELS=1 pnpm exec vitest run games/tower/src/lib/levels.build.test.ts
 * It only appends; to make levels again, take them out of levels.json first.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { planChapter } from "@game-center/puzzle-core/game/plan";
import { mkRng } from "@game-center/puzzle-core";
import type { StoredLevel } from "./levels";
import { answersLeft, completions, rateTower, type Row } from "./reason";

const FILE = join(import.meta.dirname, "levels.json");

interface Wish {
  slots: number;
  colors: number;
  attempts: number;
  /** Guesses on the board from the start, and how many answers they leave open. */
  given: number;
  left: [min: number, max: number];
  /** Only for levels with repeats: whether this answer really has a color twice. */
  twice?: boolean;
  kind?: "bonus" | "boss";
}

const small = (attempts: number, given: number, left: Wish["left"], kind?: Wish["kind"]): Wish => ({ slots: 3, colors: 4, attempts, given, left, kind });
const plain = (given: number, left: Wish["left"]): Wish => ({ slots: 4, colors: 5, attempts: 8, given, left });
const twice = (attempts: number, given: number, left: Wish["left"], has = true, kind?: Wish["kind"]): Wish =>
  ({ slots: 4, colors: 5, attempts, given, left, twice: has, kind });

/** Five slots, all five colors. */
const five = (attempts: number, given: number, left: Wish["left"], has = true): Wish => ({ slots: 5, colors: 5, attempts, given, left, twice: has });

/** One plan per chapter, of any length. The fewer clues at the start, the more answers are open. */
const PLANS: Wish[][] = [
  [
    small(6, 2, [2, 3]), small(6, 2, [3, 5]), small(6, 1, [4, 6]), small(6, 1, [7, 11]),
    plain(2, [4, 6]), plain(2, [8, 10]), plain(1, [12, 12]), plain(2, [15, 19]), plain(1, [36, 44]),
    twice(8, 2, [5, 15]), twice(8, 2, [18, 30]), twice(8, 1, [40, 80], false), twice(8, 2, [30, 50]), twice(8, 1, [80, 130]),
    small(6, 1, [3, 6], "bonus"),
    twice(7, 1, [60, 100]), twice(7, 1, [100, 160]), twice(7, 2, [25, 50], false), twice(7, 0, [625, 625]),
    twice(6, 0, [625, 625], true, "boss"),
  ],
  // From chapter 2 on: `planChapter(stages, bonus, boss)`.
  planChapter([[small(6, 1, [4, 8]), 3], [plain(2, [6, 16]), 3], [twice(8, 2, [10, 40]), 2]], small(6, 2, [2, 4]), twice(7, 1, [50, 140])),
  planChapter([[plain(1, [20, 60]), 4], [twice(7, 1, [50, 140]), 4], [five(9, 3, [3, 30]), 6]], small(6, 1, [3, 6]), five(8, 1, [100, 600])),
  planChapter([[plain(2, [6, 16]), 5], [twice(7, 1, [80, 200]), 5], [five(9, 2, [30, 200]), 5], [five(8, 2, [30, 200], false), 5]], plain(2, [4, 10]), five(7, 1, [100, 600])),
  planChapter([[twice(6, 1, [60, 160]), 4], [five(9, 2, [40, 250]), 4], [five(8, 1, [100, 600]), 4]], plain(1, [12, 40]), five(7, 0, [3125, 3125])),
  planChapter([[twice(6, 1, [60, 160]), 4], [five(8, 2, [40, 250]), 5], [five(7, 2, [100, 400]), 3], [five(7, 1, [150, 900]), 4]], twice(8, 2, [5, 15]), five(6, 0, [3125, 3125])),
];
const POOL = 4000;

/** The colors change with every try, so two levels that differ only in color names are the same level. */
function signature(rows: Row[]): string {
  const names = new Map<number, number>();
  return rows.map((row) => row.map((color) => names.get(color) ?? names.set(color, names.size).size - 1).join("")).join(" ");
}

it.skipIf(!process.env.BUILD_LEVELS)("builds the next chapter", { timeout: 600_000 }, () => {
  const stored = JSON.parse(readFileSync(FILE, "utf8")) as StoredLevel[][];
  const chapter = stored.length;
  const released = stored.flat().length;
  const plan = PLANS[chapter];
  expect(plan, "add a plan for the next chapter first").toBeDefined();
  const rowsOf = (level: StoredLevel): Row[] => [level.answer, ...level.given].map((row) => [...row].map(Number));
  const used = new Set(stored.flat().map((level) => signature(rowsOf(level))));

  /** What the player sees before the first guess. No two levels may start alike. */
  const startOf = (slots: number, colors: number, repeats: boolean, attempts: number, given: string[]) =>
    JSON.stringify([slots, colors, repeats, attempts, given]);
  const starts = new Set(stored.flat().map((l) => startOf(l.answer.length, l.colors, l.repeats, l.attempts, l.given)));

  const added = plan.map(({ slots, colors, attempts, given: count, left, twice: has, kind = "normal" }, i): StoredLevel => {
    const rng = mkRng(1_000_000 * (chapter + 1) + i);
    const repeats = has !== undefined;
    const shape = { slots, colors, repeats };
    const all = completions(shape, Array.from({ length: slots }, () => null));
    const pick = (): Row => all[Math.floor(rng() * all.length)];
    for (let tries = 0; tries < POOL; tries++) {
      const answer = pick();
      const given = Array.from({ length: count }, pick);
      const rows = [answer, ...given];
      if (repeats && new Set(answer).size < slots !== has) continue;
      if (new Set(rows.map(String)).size < rows.length || used.has(signature(rows))) continue;
      const open = answersLeft(shape, given, answer).length;
      if (open < left[0] || open > left[1]) continue;
      const { par, effort, expected, wins } = rateTower({ ...shape, answer, given }, attempts);
      if (wins < 0.95) continue;
      const start = startOf(slots, colors, repeats, attempts, given.map((row) => row.join("")));
      if (starts.has(start)) continue;
      starts.add(start);
      used.add(signature(rows));
      return {
        id: `tower-${String(released + i + 1).padStart(3, "0")}`,
        kind, attempts, par, effort, colors, repeats, expected,
        answer: answer.join(""),
        given: given.map((row) => row.join("")),
      };
    }
    throw new Error(`no puzzle for level ${i + 1}`);
  });
  const chapters = [...stored, added].map(
    (levels) => `  [\n${levels.map((level) => `    ${JSON.stringify(level)}`).join(",\n")}\n  ]`,
  );
  writeFileSync(FILE, `[\n${chapters.join(",\n")}\n]\n`);
});
