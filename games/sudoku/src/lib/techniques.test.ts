// @vitest-environment node
import { describe, expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import fixtures from "./techniques.fixtures.json";
import { findAnswers, makeSudoku } from "./generator";
import { applyStep, findStep, rateSudoku, stateOf } from "./reason";
import { shapeOf } from "./grid";
import { TECHNIQUES } from "./techniques";

const SINGLES = ["fullHouse", "hiddenSingle", "nakedSingle"];
/** The rules of a variant have their own tests, in variants.test.ts. */
const VARIANT = ["cageSingle", "thermoOrder", "cageSums", "fortyFive", "parity", "dot", "sign", "whisper", "renban", "palindrome", "arrow", "sandwich", "skyscraperClue", "littleKiller", "nonConsecutive", "compare", "clone", "between", "zipper", "entropic", "modular", "regionSum"];
type Fixture = { givens: string; values: string; cand: number[] };

const sound = (answer: number[], step: NonNullable<ReturnType<(typeof TECHNIQUES)[number]["find"]>>) =>
  (!step.place || answer[step.place.cell] === step.place.digit) && step.remove.every(([cell, digit]) => answer[cell] !== digit);

describe("Sudoku techniques", () => {
  it("go from light to heavy, each with its own name", () => {
    expect(new Set(TECHNIQUES.map((t) => t.id)).size).toBe(TECHNIQUES.length);
    TECHNIQUES.forEach((t, i) => expect(t.cost).toBeGreaterThanOrEqual(TECHNIQUES[i - 1]?.cost ?? 0));
  });

  // Each board is one where the technique works, after the lighter steps.
  it.each(TECHNIQUES.filter((t) => ![...SINGLES, ...VARIANT].includes(t.id)))("$name finds a step that keeps the answer", (technique) => {
    const fixture = (fixtures as Record<string, Fixture>)[technique.id];
    const [answer] = findAnswers({ size: 9 }, [...fixture.givens].map(Number), 1);
    const state = { shape: shapeOf(9), values: [...fixture.values].map(Number), cand: [...fixture.cand] };
    const step = technique.find(state)!;
    expect(step).not.toBeNull();
    expect(step.place || step.remove.length > 0).toBeTruthy();
    expect(sound(answer, step)).toBe(true);
  });

  it("never remove a digit of the answer, on many puzzles", { timeout: 60_000 }, () => {
    const rng = mkRng(5);
    let beyond = 0;
    for (const size of [4, 6, 9] as const) {
      for (let n = 0; n < 60; n++) {
        const puzzle = makeSudoku({ size, givens: 0 }, rng)!;
        const answers = findAnswers(puzzle, puzzle.givens, 2);
        expect(answers).toHaveLength(1);
        const state = stateOf(puzzle, puzzle.givens);
        for (let found = findStep(state); found; found = findStep(state)) {
          expect(sound(answers[0], found.step), found.technique.id).toBe(true);
          applyStep(state, found.step);
        }
        expect(state.values.every((digit, i) => digit === 0 || digit === answers[0][i])).toBe(true);
        if (state.values.includes(0)) beyond++;
      }
    }
    // A few puzzles need a guess or a rarer pattern; the level builder and the sandbox leave those out.
    expect(beyond).toBeLessThan(9);
  });

  it("do not rate a puzzle that needs more than they are allowed", () => {
    const puzzle = { size: 9 as const, givens: [...(fixtures as Record<string, Fixture>).alsXz.givens].map(Number) };
    expect(rateSudoku(puzzle, SINGLES.length)).toBeNull();
    expect(rateSudoku(puzzle)!.hardest).toBeGreaterThan(SINGLES.length);
  });
});
