// @vitest-environment node
import { describe, expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { findAnswers, makeRegions, makeSudoku, makeThermos } from "./generator";
import { shapeOf, type Spec } from "./grid";
import { puzzleOf, storedOf } from "./levels";
import { applyStep, findStep, rateSudoku, stateOf, type SudokuLevelPuzzle } from "./reason";
import { pickPuzzles, VARIANTS, type Variant } from "./recipes";
import { conflictsOf, sudokuRules } from "./rules";
import { make, presets } from "./sandbox";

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
