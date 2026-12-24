/** Sudoku for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import type { GameRules } from "@game-center/puzzle-core/game";
import { findAnswers } from "./generator";
import { bit, shapeOf } from "./grid";
import { nextDigit, type SudokuLevelPuzzle } from "./reason";

/**
 * The digits on the board, givens included, and the player's own marks: small digits in the corners or in the middle
 * of a cell (bit masks), and a color (0 is none).
 */
export interface SudokuBoard {
  digits: number[];
  corner: number[];
  center: number[];
  colors: number[];
}

export type Mode = "digit" | "corner" | "center" | "color";

/** One entry for every picked cell; one undo takes it back. The value 0 erases. */
export interface SudokuMove {
  cells: number[];
  mode: Mode;
  value: number;
}

export const placeKey = (cell: number): string => String(cell);

const blank = (digits: readonly number[]): SudokuBoard => {
  const none = () => digits.map(() => 0);
  return { digits: [...digits], corner: none(), center: none(), colors: none() };
};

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
  createBoard: ({ givens }) => blank(givens),

  applyMove({ size, givens }, board, { cells, mode, value }) {
    if (value < 0 || value > size) return null;
    const next: SudokuBoard = {
      digits: [...board.digits],
      corner: [...board.corner],
      center: [...board.center],
      colors: [...board.colors],
    };
    const inside = cells.filter((cell) => board.digits[cell] !== undefined);
    // A given never changes, but it can be colored.
    const open = inside.filter((cell) => givens[cell] === 0);
    if (mode === "color") {
      for (const cell of inside) next.colors[cell] = value;
    } else if (value === 0) {
      // Erasing takes the digits first, then the small marks, then the colors.
      if (open.some((cell) => next.digits[cell])) for (const cell of open) next.digits[cell] = 0;
      else if (open.some((cell) => next.corner[cell] || next.center[cell])) for (const cell of open) next.corner[cell] = next.center[cell] = 0;
      else for (const cell of inside) next.colors[cell] = 0;
    } else if (mode === "digit") {
      for (const cell of open) {
        next.digits[cell] = value;
        next.corner[cell] = next.center[cell] = 0;
        // A placed digit is no longer a mark beside it.
        for (const peer of shapeOf(size).peers[cell]) {
          next.corner[peer] &= ~bit(value);
          next.center[peer] &= ~bit(value);
        }
      }
    } else {
      const empty = open.filter((cell) => !next.digits[cell]);
      // As on paper: the mark comes off only when every picked cell has it.
      const all = empty.every((cell) => next[mode][cell] & bit(value));
      for (const cell of empty) next[mode][cell] = all ? next[mode][cell] & ~bit(value) : next[mode][cell] | bit(value);
    }
    return JSON.stringify(next) === JSON.stringify(board) ? null : { board: next };
  },

  placeOf: ({ cells }) => placeKey(cells[0]),

  status(puzzle, { digits }) {
    return !digits.includes(0) && conflictsOf(puzzle, digits).pairs === 0 ? "won" : "playing";
  },

  /** Pairs of equal digits that see each other. A note is the player's own and breaks none. */
  violations: (puzzle, { digits }) => conflictsOf(puzzle, digits).pairs,

  wrongPlaces: (puzzle, board) => wrongCells(puzzle, board).map(placeKey),

  hint(puzzle, board) {
    const [wrong] = wrongCells(puzzle, board);
    if (wrong !== undefined) return { move: { cells: [wrong], mode: "digit", value: 0 }, reason: "fixWrong" };
    const next = nextDigit(puzzle.size, board.digits);
    if (next) {
      return { move: { cells: [next.cell], mode: "digit", value: next.digit }, reason: next.technique, because: next.because.map(placeKey) };
    }
    const cell = board.digits.indexOf(0);
    const answer = answerOf(puzzle);
    return cell < 0 || !answer ? null : { move: { cells: [cell], mode: "digit", value: answer[cell] }, reason: "free" };
  },

  solve(puzzle) {
    const answer = answerOf(puzzle);
    return answer && blank(answer);
  },
};
