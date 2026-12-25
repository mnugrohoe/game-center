// @vitest-environment node
import { describe, expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { inTier } from "@game-center/puzzle-core/game/grade";
import { addFog, litOf, visibleOf } from "./fog";
import { findAnswers, makeRegions, makeSudoku, makeThermos } from "./generator";
import { shapeOf, type Spec } from "./grid";
import type { LineKind } from "./marks";
import { puzzleOf, storedOf } from "./levels";
import { applyStep, findStep, nextDigit, rateSudoku, stateOf, type SudokuLevelPuzzle } from "./reason";
import { GRADE_CUTS, pickPuzzles, VARIANTS, type Variant } from "./recipes";
import { answerOf, conflictsOf, seenBy, sudokuRules } from "./rules";
import { effort, make, presets } from "./sandbox";

const empty = (spec: Spec): SudokuLevelPuzzle => ({ ...spec, givens: Array(spec.size ** 2).fill(0) });

describe("Sudoku variants", () => {
  it.each(Object.keys(VARIANTS) as Variant[])("%s: one answer, and no step ever removes it", { timeout: 60_000 }, (variant) => {
    const rng = mkRng(11);
    for (const size of [4, 6, 9] as const) {
      for (let made = 0, tries = 0; made < 8 && tries < 200; tries++) {
        const puzzle = makeSudoku({ ...VARIANTS[variant].rules, size, givens: 0 }, rng);
        if (!puzzle) continue;
        const answers = findAnswers(puzzle, puzzle.givens, 2);
        if (answers.length !== 1) continue;
        made++;
        expect(puzzle.cages?.every((cage) => cage.cells.length > 1) ?? true).toBe(true);
        const state = stateOf(puzzle, puzzle.givens);
        for (let found = findStep(state); found; found = findStep(state)) {
          const { place, remove } = found.step;
          const sound = (!place || answers[0][place.cell] === place.digit) && remove.every(([cell, digit]) => answers[0][cell] !== digit);
          expect(sound, found.technique.id).toBe(true);
          applyStep(state, found.step);
        }
        // Stored and read again it is the same puzzle.
        expect(puzzleOf({ id: "", kind: "normal", par: 0, effort: 0, ...storedOf(puzzle) })).toEqual(puzzle);
      }
    }
  });

  it.each(presets.map((preset) => [preset.name, preset] as const))("sandbox preset %s makes a puzzle", { timeout: 60_000 }, (_, preset) => {
    const rng = mkRng(6);
    let made = null;
    for (let n = 0; n < 400 && !made; n++) made = make(preset.values, rng);
    expect(made).not.toBeNull();
  });

  it("cuts jigsaw regions of the same size, each in one piece", () => {
    const rng = mkRng(2);
    for (const size of [4, 6, 9] as const) {
      const regions = makeRegions(size, rng);
      expect(regions).not.toEqual(shapeOf(size).boxOf);
      for (const cells of shapeOf({ size, regions }).boxes) {
        expect(cells).toHaveLength(size);
        const seen = new Set([cells[0]]);
        for (const cell of seen) {
          for (const next of cells) {
            const apart = Math.abs(next - cell);
            if (apart === size || (apart === 1 && Math.floor(next / size) === Math.floor(cell / size))) seen.add(next);
          }
        }
        expect(seen.size).toBe(size);
      }
    }
  });

  it("never crosses two thermometers", () => {
    const rng = mkRng(4);
    for (let n = 0; n < 40; n++) {
      const answer = findAnswers({ size: 9 }, Array(81).fill(0), 1)[0];
      const steps = makeThermos(9, answer, 9, rng).flatMap((line) => line.slice(1).map((cell, i) => [line[i], cell]));
      const middles = steps
        .filter(([a, b]) => Math.floor(a / 9) !== Math.floor(b / 9) && a % 9 !== b % 9)
        .map(([a, b]) => `${(Math.floor(a / 9) + Math.floor(b / 9)) / 2},${((a % 9) + (b % 9)) / 2}`);
      expect(new Set(middles).size).toBe(middles.length);
    }
  });

  it("counts a wrong cage sum, a falling thermometer, and a repeat on a diagonal as broken rules", () => {
    const digits = (at: Record<number, number>) => Array.from({ length: 16 }, (_, i) => at[i] ?? 0);
    const killer = empty({ size: 4, cages: [{ sum: 3, cells: [0, 1] }] });
    expect(conflictsOf(killer, digits({ 0: 1, 1: 2 })).pairs).toBe(0);
    expect(conflictsOf(killer, digits({ 0: 1, 1: 3 }))).toMatchObject({ sum: true, repeat: false });
    const thermo = empty({ size: 4, thermos: [[0, 1, 2]] });
    expect(conflictsOf(thermo, digits({ 0: 1, 2: 3 })).pairs).toBe(0);
    expect(conflictsOf(thermo, digits({ 0: 2, 2: 3 }))).toMatchObject({ order: true, cells: new Set([0, 2]) });
    expect(conflictsOf(empty({ size: 4, diagonal: true }), digits({ 0: 1, 10: 1 })).repeat).toBe(true);
    // A full board that only breaks a cage does not win.
    const solved = findAnswers({ size: 4 }, Array(16).fill(0), 1)[0];
    expect(sudokuRules.status(empty({ size: 4, cages: [{ sum: 1, cells: [0, 1] }] }), sudokuRules.createBoard({ size: 4, givens: solved }, {}, 0), {})).toBe("playing");
  });

  it.each([
    ["classic", "hard"],
    ["jigsaw", "normal"],
    ["thermo", "hard"],
    ["killer", "super"],
  ] as const)("picks a 9×9 %s puzzle of grade %s", { timeout: 60_000 }, (variant, grade) => {
    const [picked] = pickPuzzles({ variant, size: 9, grade }, mkRng(8));
    expect(rateSudoku(picked.puzzle)).toEqual(picked.rating);
  });
});

describe("Sudoku fog", () => {
  const rng = mkRng(5);
  const make9 = (variant: Variant) => {
    for (let tries = 0; tries < 50; tries++) {
      const puzzle = makeSudoku({ ...VARIANTS[variant].rules, size: 9, givens: 0 }, rng);
      const foggy = puzzle && addFog(puzzle, rng);
      if (foggy) return foggy;
    }
    throw new Error(`no ${variant} puzzle`);
  };

  it.each(["killer", "kropki", "thermo"] as Variant[])("%s: can be solved from what is in sight, and ends clear", { timeout: 60_000 }, (variant) => {
    const puzzle = make9(variant);
    const answer = answerOf(puzzle)!;
    const digits = [...puzzle.givens];
    while (digits.includes(0)) {
      const next = nextDigit(seenBy(puzzle, digits), digits)!;
      expect(answer[next.cell]).toBe(next.digit);
      digits[next.cell] = next.digit;
    }
    expect(litOf(puzzle, digits, answer).size).toBe(81);
    expect(puzzleOf({ id: "", kind: "normal", par: 0, effort: 0, ...storedOf(puzzle) })).toEqual(puzzle);
  });

  it("is cleared by a right digit only, and hides the rules of dark cells", () => {
    const puzzle: SudokuLevelPuzzle = { ...empty({ size: 4, cages: [{ sum: 3, cells: [14, 15] }] }), fog: [0] };
    const answer = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
    const at = (cell: number, digit: number) => puzzle.givens.map((_, i) => (i === cell ? digit : 0));
    expect(litOf(puzzle, at(10, 1), answer)).toEqual(new Set([0]));
    expect(litOf(puzzle, at(10, 4), answer).has(15)).toBe(true);
    expect(visibleOf(puzzle, new Set([14])).cages).toEqual([]);
    expect(visibleOf(puzzle, new Set([14, 15])).cages).toHaveLength(1);
  });
});

describe("Sudoku sandbox tiers", () => {
  const values = { ...presets[0].values, shape: 3, upTo: 99, atLeast: 1 };
  const first = (tier: number, variant: Variant) => {
    const kind = Object.keys(VARIANTS).indexOf(variant) + 1;
    for (let seed = 1; seed <= 200; seed++) {
      const made = make({ ...values, variant: kind, tier }, mkRng(seed));
      if (made && inTier(effort(made.puzzle, made.rules), GRADE_CUTS, tier)) return { seed, puzzle: made.puzzle };
    }
    return null;
  };

  it.each(["classic", "kropki", "sandwich"] as Variant[])("%s: the same tier and seed give the same puzzle", { timeout: 120_000 }, (variant) => {
    const found = first(2, variant);
    expect(found).not.toBeNull();
    const again = make({ ...values, variant: Object.keys(VARIANTS).indexOf(variant) + 1, tier: 2 }, mkRng(found!.seed));
    expect(again?.puzzle).toEqual(found!.puzzle);
  });
});

describe("Sudoku clue rules", () => {
  const board = (marks: NonNullable<Spec["marks"]>, digits: Record<number, number>) =>
    conflictsOf(empty({ size: 9, marks }), Array.from({ length: 81 }, (_, i) => digits[i] ?? 0)).clue;

  it("marks a broken clue, and leaves one that can still be kept", () => {
    const xv: Spec["marks"] = { edges: [{ a: 0, b: 1, kind: "x" }] };
    expect(board(xv, { 0: 3, 1: 6 })).toBe(true);
    expect(board(xv, { 0: 3, 1: 7 })).toBe(false);
    expect(board(xv, { 0: 3 })).toBe(false);
    const arrow: Spec["marks"] = { arrows: [[0, 1, 2]] };
    expect(board(arrow, { 0: 2, 1: 5 })).toBe(true);
    expect(board(arrow, { 0: 9, 1: 5 })).toBe(false);
    const sandwich: Spec["marks"] = { outsideKind: "sandwich", outside: [{ side: "left", at: 0, value: 5 }] };
    expect(board(sandwich, { 0: 1, 1: 6, 2: 9 })).toBe(true);
    expect(board(sandwich, { 0: 1, 1: 5, 2: 9 })).toBe(false);
  });

  it("reads the lines, signs, clones, and neighbours", () => {
    const line = (kind: LineKind, cells: number[]): NonNullable<Spec["marks"]> => ({ lines: [{ kind, cells }] });
    const between = line("between", [0, 1, 2]);
    expect(board(between, { 0: 2, 1: 5, 2: 8 })).toBe(false);
    expect(board(between, { 0: 2, 1: 9, 2: 8 })).toBe(true);
    const zipper = line("zipper", [0, 1, 2]);
    expect(board(zipper, { 0: 2, 1: 7, 2: 5 })).toBe(false);
    expect(board(zipper, { 0: 2, 1: 7, 2: 4 })).toBe(true);
    // Cells 2 and 3 are in two boxes: each side is one piece.
    const regionSum = line("regionSum", [1, 2, 3]);
    expect(board(regionSum, { 1: 2, 2: 4, 3: 6 })).toBe(false);
    expect(board(regionSum, { 1: 2, 2: 4, 3: 7 })).toBe(true);
    const entropic = line("entropic", [0, 1, 2]);
    expect(board(entropic, { 0: 1, 1: 5, 2: 9 })).toBe(false);
    expect(board(entropic, { 0: 1, 2: 3 })).toBe(true);
    const modular = line("modular", [0, 1, 2]);
    expect(board(modular, { 0: 1, 1: 5, 2: 9 })).toBe(false);
    expect(board(modular, { 0: 1, 1: 4 })).toBe(true);
    const less: Spec["marks"] = { edges: [{ a: 1, b: 0, kind: "less" }] };
    expect(board(less, { 0: 5, 1: 3 })).toBe(false);
    expect(board(less, { 0: 3, 1: 5 })).toBe(true);
    const clones: Spec["marks"] = { clones: [[[0, 1], [30, 31]]] };
    expect(board(clones, { 0: 4, 30: 4 })).toBe(false);
    expect(board(clones, { 0: 4, 30: 5 })).toBe(true);
    const apart = empty({ size: 9, nonConsecutive: true });
    const two = (first: number, second: number) => conflictsOf(apart, apart.givens.map((_, i) => (i === 0 ? first : i === 1 ? second : 0))).clue;
    expect(two(4, 5)).toBe(true);
    expect(two(4, 6)).toBe(false);
  });
});
