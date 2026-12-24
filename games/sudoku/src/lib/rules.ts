/** Sudoku for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import type { GameRules } from "@game-center/puzzle-core/game";
import { findAnswers } from "./generator";
import { bit, shapeOf } from "./grid";
import { nextDigit, type SudokuLevelPuzzle } from "./reason";

/** The digits on the board, givens included, and the small notes of the player as bit masks. */
export interface SudokuBoard {
  digits: number[];
  notes: number[];
}

/** A digit (0 erases the cell), or a note switched on or off. */
export type SudokuMove = { cell: number; digit: number } | { cell: number; note: number };

export const placeKey = (cell: number): string => String(cell);

const answers = new WeakMap<SudokuLevelPuzzle, number[] | null>();
export function answerOf(puzzle: SudokuLevelPuzzle): number[] | null {
  if (!answers.has(puzzle)) answers.set(puzzle, findAnswers(puzzle.size, puzzle.givens, 1)[0] ?? null);
  return answers.get(puzzle)!;
}

/** Cells that hold the same digit as a cell they see. */
export function conflictsOf({ size }: SudokuLevelPuzzle, digits: readonly number[]): { cells: ReadonlySet<number>; pairs: number } {
  const { peers } = shapeOf(size);
  const cells = new Set<number>();
  let pairs = 0;
  digits.forEach((digit, i) => {
    if (!digit) return;
    for (const other of peers[i]) {
      if (other > i && digits[other] === digit) {
        cells.add(i).add(other);
        pairs++;
      }
    }
  });
  return { cells, pairs };
}

const wrongCells = (puzzle: SudokuLevelPuzzle, { digits }: SudokuBoard): number[] => {
  const answer = answerOf(puzzle);
  return digits.flatMap((digit, i) => (digit && answer && answer[i] !== digit ? [i] : []));
};

export const sudokuRules: GameRules<SudokuLevelPuzzle, SudokuBoard, SudokuMove> = {
  createBoard: ({ givens }) => ({ digits: [...givens], notes: givens.map(() => 0) }),

  applyMove({ size, givens }, board, move) {
    const { cell } = move;
    // A given never changes.
    if (givens[cell] !== 0) return null;
    const digits = [...board.digits];
    const notes = [...board.notes];
    if ("note" in move) {
      if (digits[cell] || move.note < 1 || move.note > size) return null;
      notes[cell] ^= bit(move.note);
    } else {
      const { digit } = move;
      if (digit < 0 || digit > size || (digits[cell] === digit && !notes[cell])) return null;
      digits[cell] = digit;
      notes[cell] = 0;
      // A placed digit is no longer a note beside it; one undo brings both back.
      if (digit) for (const peer of shapeOf(size).peers[cell]) notes[peer] &= ~bit(digit);
    }
    return { board: { digits, notes } };
  },

  placeOf: ({ cell }) => placeKey(cell),

  status(puzzle, { digits }) {
    return !digits.includes(0) && conflictsOf(puzzle, digits).pairs === 0 ? "won" : "playing";
  },

  /** Pairs of equal digits that see each other. A note is the player's own and breaks none. */
  violations: (puzzle, { digits }) => conflictsOf(puzzle, digits).pairs,

  wrongPlaces: (puzzle, board) => wrongCells(puzzle, board).map(placeKey),

  hint(puzzle, board) {
    const [wrong] = wrongCells(puzzle, board);
    if (wrong !== undefined) return { move: { cell: wrong, digit: 0 }, reason: "fixWrong" };
    const next = nextDigit(puzzle.size, board.digits);
    if (next) {
      return { move: { cell: next.cell, digit: next.digit }, reason: next.technique, because: next.because.map(placeKey) };
    }
    const cell = board.digits.indexOf(0);
    const answer = answerOf(puzzle);
    return cell < 0 || !answer ? null : { move: { cell, digit: answer[cell] }, reason: "free" };
  },

  solve(puzzle) {
    const answer = answerOf(puzzle);
    return answer && { digits: [...answer], notes: answer.map(() => 0) };
  },
};
