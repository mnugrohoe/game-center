/**
 * How to ask for a puzzle: a variant, a board size, and a grade. The level builder and the sandbox both go through
 * `pickPuzzles`, so a level plan is only a list of those three words.
 */
import { gradeOf, type Grade, type GradeCuts } from "@game-center/puzzle-core/game/grade";
import type { RngFn } from "@game-center/puzzle-core/types";
import { makeSudoku, type Wanted } from "./generator";
import { rateSudoku, type Rating, type SudokuLevelPuzzle } from "./reason";

/** From these efforts a level is normal, hard, and super hard. */
export const GRADE_CUTS: GradeCuts = [40, 80, 130];

export type Variant = "classic" | "jigsaw" | "diagonal" | "thermo" | "killer" | "jigsawThermo" | "diagonalKiller";

export const VARIANTS: Record<Variant, { name: string; rules: Omit<Wanted, "size" | "givens"> }> = {
  classic: { name: "Classic", rules: {} },
  jigsaw: { name: "Jigsaw", rules: { jigsaw: true } },
  diagonal: { name: "Diagonal", rules: { diagonal: true } },
  thermo: { name: "Thermo", rules: { thermo: true } },
  killer: { name: "Killer", rules: { killer: true } },
  jigsawThermo: { name: "Jigsaw thermo", rules: { jigsaw: true, thermo: true } },
  diagonalKiller: { name: "Diagonal killer", rules: { diagonal: true, killer: true } },
};

/** The share of cells given at the start, from a lot to as few as possible. */
const GIVEN: Record<Grade, [most: number, fewest: number]> = {
  easy: [0.7, 0.4],
  normal: [0.55, 0.3],
  hard: [0.4, 0],
  super: [0.3, 0],
};

export interface Recipe {
  variant: Variant;
  size: Wanted["size"];
  grade: Grade;
}

export interface Picked {
  puzzle: SudokuLevelPuzzle;
  rating: Rating;
}

/** Puzzles that match the recipe, lightest first: at most `enough`, out of at most `tries`. */
export function pickPuzzles({ variant, size, grade }: Recipe, rng: RngFn, enough = 1, tries = 400): Picked[] {
  const [most, fewest] = GIVEN[grade];
  const found: Picked[] = [];
  for (let n = 0; n < tries && found.length < enough; n++) {
    const givens = Math.round(size * size * (fewest + rng() * (most - fewest)));
    const puzzle = makeSudoku({ ...VARIANTS[variant].rules, size, givens }, rng);
    const rating = puzzle && rateSudoku(puzzle);
    if (puzzle && rating && gradeOf(rating.effort, GRADE_CUTS) === grade) found.push({ puzzle, rating });
  }
  return found.sort((a, b) => a.rating.effort - b.rating.effort);
}
