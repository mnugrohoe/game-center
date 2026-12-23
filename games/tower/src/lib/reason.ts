/**
 * Plays Tower the way a careful person does: every guess fits all clues so far.
 * Used as the bot that rates levels, and to check a guess against the clues.
 */
import { mkRng } from "@game-center/puzzle-core";
import { validateTowerGuess } from "./validation";

export type Row = number[];

export interface TowerLevelPuzzle {
  slots: number;
  /** How many colors there are; a color is a number from 0. */
  colors: number;
  /** Whether a color can be in the answer more than once. */
  repeats: boolean;
  answer: Row;
  /** Guesses that are on the board from the start. They cost no attempt. */
  given: Row[];
  /** Guesses the bot needs on average, rounded up. Every guess after that counts as a mistake. */
  expected: number;
}
type Shape = Pick<TowerLevelPuzzle, "slots" | "colors" | "repeats">;

/** Seconds to fill one slot, and to keep one earlier clue in mind during a guess. Bot estimates. */
const SLOT_SECONDS = 1.5;
const CLUE_SECONDS = 5;
const GAMES = 300;

export function sameClue(guess: Row, row: Row, answer: Row): boolean {
  const seen = validateTowerGuess(row, answer);
  const wanted = validateTowerGuess(row, guess);
  return seen.exactMatches === wanted.exactMatches && seen.partialMatches === wanted.partialMatches;
}

/** Every way to fill the open slots (null) of a row. */
export function completions({ colors, repeats }: Shape, start: readonly (number | null)[]): Row[] {
  return start.reduce<Row[]>(
    (rows, fixed) =>
      rows.flatMap((row) =>
        Array.from({ length: colors }, (_, color) => color)
          .filter((color) => (fixed === null || color === fixed) && (repeats || !row.includes(color)))
          .map((color) => [...row, color]),
      ),
    [[]],
  );
}

/** The answers that fit every clue on the board. */
export function answersLeft(shape: Shape, rows: readonly Row[], answer: Row): Row[] {
  return completions(shape, Array.from({ length: shape.slots }, () => null)).filter((guess) =>
    rows.every((row) => sameClue(guess, row, answer)),
  );
}

export interface Rating {
  /** Average seconds of thinking. */
  effort: number;
  /** Estimated solving time in seconds. */
  par: number;
  expected: number;
  /** Answers that fit the given guesses. */
  left: number;
  /** Share of games the bot wins within the attempts, 0 to 1. */
  wins: number;
}

/** Plays the level many times with random guesses that fit all clues. Always the same result for the same level. */
export function rateTower(puzzle: Omit<TowerLevelPuzzle, "expected">, attempts: number): Rating {
  const { answer, given, slots } = puzzle;
  const rng = mkRng(1);
  const start = answersLeft(puzzle, given, answer);
  let guesses = 0;
  let seconds = 0;
  let won = 0;
  for (let game = 0; game < GAMES; game++) {
    let left = start;
    for (let used = 1; ; used++) {
      const guess = left[Math.floor(rng() * left.length)];
      guesses++;
      seconds += slots * SLOT_SECONDS + (given.length + used - 1) * CLUE_SECONDS;
      if (validateTowerGuess(guess, answer).isCorrect) {
        if (used <= attempts) won++;
        break;
      }
      left = left.filter((other) => sameClue(other, guess, answer));
    }
  }
  const effort = Math.round((seconds / GAMES) * 10) / 10;
  return {
    effort,
    par: Math.round(5 + effort),
    expected: Math.ceil(guesses / GAMES),
    left: start.length,
    wins: won / GAMES,
  };
}
