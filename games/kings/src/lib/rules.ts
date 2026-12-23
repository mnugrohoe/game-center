/** Kings for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import type { GameRules } from "@game-center/puzzle-core/game";
import {
  attacks, emptyMarks, findSolutions, keepPossible, kingsOn, nextStep, place,
  type Cell, type KingsLevelPuzzle, type Mark, type Marks,
} from "./reason";

/** One move can set several cells: a step of thinking, or a drag, often crosses out more than one. */
export interface KingsMove {
  cells: Cell[];
  mark: Mark;
}

export const placeKey = ([r, c]: Cell): string => `${r}-${c}`;

export const kingsRules: GameRules<KingsLevelPuzzle, Marks, KingsMove> = {
  createBoard: ({ size }) => emptyMarks(size),

  applyMove(_, board, { cells, mark }) {
    const changed = cells.filter(([r, c]) => board[r]?.[c] !== undefined && board[r][c] !== mark);
    return changed.length > 0 ? { board: place(board, { cells: changed, mark }) } : null;
  },

  placeOf: ({ cells }) => placeKey(cells[0]),

  status(puzzle, board) {
    return kingsOn(board).length === puzzle.size && kingsRules.violations(puzzle, board) === 0 ? "won" : "playing";
  },

  /** Pairs of kings that break a rule. A cross is a note of the player and breaks none. */
  violations(puzzle, board) {
    const kings = kingsOn(board);
    return kings.flatMap((king, i) => kings.slice(i + 1).filter((other) => attacks(puzzle, king, other))).length;
  },

  wrongPlaces: (puzzle, board) => keepPossible(puzzle, board).wrong.map(placeKey),

  hint(puzzle, board) {
    const { kept, wrong } = keepPossible(puzzle, board);
    if (wrong.length > 0) {
      const [r, c] = wrong[0];
      // No king can stand where a wrong king is, and one must stand where a wrong cross is.
      return board[r][c] === 2
        ? { move: { cells: [[r, c]], mark: 1 }, reason: "fixKing" }
        : { move: { cells: [[r, c]], mark: 2 }, reason: "fixCross" };
    }
    const step = nextStep(puzzle, kept);
    return step && { move: { cells: step.cells, mark: step.mark }, reason: step.reason, because: step.because?.map(placeKey) };
  },

  solve(puzzle) {
    const [columns] = findSolutions(puzzle, emptyMarks(puzzle.size), 1);
    return columns ? place(emptyMarks(puzzle.size), { cells: columns.map((c, r): Cell => [r, c]), mark: 2 }) : null;
  },
};
