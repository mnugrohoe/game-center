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

export type Variant =
  | "classic" | "jigsaw" | "diagonal" | "thermo" | "killer" | "jigsawThermo" | "diagonalKiller"
  | "antiKnight" | "antiKing" | "kropki" | "xv" | "parity" | "arrow" | "whisper" | "renban" | "palindrome"
  | "sandwich" | "littleKiller" | "skyscraper"
  | "nonConsecutive" | "greaterLess" | "clone" | "between" | "zipper" | "regionSum" | "entropic" | "modular";

export const VARIANTS: Record<Variant, { name: string; rules: Omit<Wanted, "size" | "givens"> }> = {
  classic: { name: "Classic", rules: {} },
  jigsaw: { name: "Jigsaw", rules: { jigsaw: true } },
  diagonal: { name: "Diagonal", rules: { diagonal: true } },
  thermo: { name: "Thermo", rules: { thermo: true } },
  killer: { name: "Killer", rules: { killer: true } },
  jigsawThermo: { name: "Jigsaw thermo", rules: { jigsaw: true, thermo: true } },
  diagonalKiller: { name: "Diagonal killer", rules: { diagonal: true, killer: true } },
  antiKnight: { name: "Anti-knight", rules: { antiKnight: true } },
  antiKing: { name: "Anti-king", rules: { antiKing: true } },
  kropki: { name: "Kropki", rules: { clue: "kropki" } },
  xv: { name: "XV", rules: { clue: "xv" } },
  parity: { name: "Odd and even", rules: { clue: "parity" } },
  arrow: { name: "Arrow", rules: { clue: "arrow" } },
  whisper: { name: "German whisper", rules: { clue: "whisper" } },
  renban: { name: "Renban", rules: { clue: "renban" } },
  palindrome: { name: "Palindrome", rules: { clue: "palindrome" } },
  sandwich: { name: "Sandwich", rules: { clue: "sandwich" } },
  littleKiller: { name: "Little killer", rules: { clue: "littleKiller" } },
  skyscraper: { name: "Skyscraper", rules: { clue: "skyscraper" } },
  // New variants go at the end: the sandbox counts them, and a seed must keep making the same puzzle.
  nonConsecutive: { name: "Non-consecutive", rules: { nonConsecutive: true } },
  greaterLess: { name: "Greater or less", rules: { clue: "greaterLess" } },
  clone: { name: "Clone", rules: { clue: "clone" } },
  between: { name: "Between line", rules: { clue: "between" } },
  zipper: { name: "Zipper line", rules: { clue: "zipper" } },
  regionSum: { name: "Region sum line", rules: { clue: "regionSum" } },
  entropic: { name: "Entropic line", rules: { clue: "entropic" } },
  modular: { name: "Modular line", rules: { clue: "modular" } },
};

/** Fog hides what is drawn inside the board, so it needs a variant that draws something there. */
export const canFog = (variant: Variant): boolean => {
  const { killer, thermo, clue } = VARIANTS[variant].rules;
  return !!(killer || thermo || (clue && !["sandwich", "littleKiller", "skyscraper"].includes(clue)));
};

/** The share of cells given at the start, from a lot to as few as possible. */
export const GIVEN: Record<Grade, [most: number, fewest: number]> = {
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
