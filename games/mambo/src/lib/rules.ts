/** Mambo for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import type { GameRules } from "@game-center/puzzle-core/game";
import type { MamboCellValue } from "../types";
import { completeGrid, copyGrid, keepPossible, nextStep, type Grid, type MamboLevelPuzzle } from "./reason";
import { validateMamboBoard } from "./validation";

export interface MamboMove {
  r: number;
  c: number;
  v: MamboCellValue;
}

export const placeKey = (r: number, c: number): string => `${r}-${c}`;

export const mamboRules: GameRules<MamboLevelPuzzle, Grid, MamboMove> = {
  createBoard: (puzzle) => copyGrid(puzzle.grid),

  applyMove(puzzle, board, { r, c, v }) {
    if (puzzle.grid[r]?.[c] !== 0 || board[r][c] === v) return null;
    const next = copyGrid(board);
    next[r][c] = v;
    return { board: next };
  },

  placeOf: ({ r, c }) => placeKey(r, c),

  status(puzzle, board) {
    if (board.some((row) => row.includes(0))) return "playing";
    return mamboRules.violations(puzzle, board) === 0 ? "won" : "playing";
  },

  violations(puzzle, board) {
    const found = validateMamboBoard(board, puzzle.constraints, puzzle.size);
    return found.threeInRowCells.size + found.countErrorCells.size + found.constraintErrorGaps.size;
  },

  wrongPlaces: (puzzle, board) => keepPossible(puzzle, board).wrong.map(({ r, c }) => placeKey(r, c)),

  hint(puzzle, board) {
    const { kept, wrong } = keepPossible(puzzle, board);
    if (wrong.length > 0) {
      const done = completeGrid(puzzle, kept);
      const { r, c } = wrong[0];
      return done && { move: { r, c, v: done[r][c] }, reason: "fix" };
    }
    const step = nextStep(puzzle, kept);
    return step && {
      move: { r: step.r, c: step.c, v: step.v },
      reason: step.reason,
      because: step.because?.map(({ r, c }) => placeKey(r, c)),
    };
  },

  solve: (puzzle) => completeGrid(puzzle, puzzle.grid),
};
