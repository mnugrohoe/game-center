/** Connect Pipe for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import type { GameRules } from "@game-center/puzzle-core/game";
import { complete, turn, type PipesPuzzle } from "./pipes";
import { solveByThinking } from "./reason";

/** Added to the openings of a piece the player has locked. */
export const LOCK = 16;
export const maskOf = (value: number) => value & ~LOCK;
export const isLocked = (value: number) => (value & LOCK) !== 0;

/** One number per cell: the piece, plus LOCK. */
export type PipesBoard = number[];

/** A tap turns, a hold locks or unlocks, a hint puts a piece where it belongs and locks it. */
export type PipesMove = { cell: number } & ({ type: "turn" | "lock" } | { type: "set"; mask: number });

const answers = new WeakMap<PipesPuzzle, number[] | null>();
/** The one solution, or null for a board that cannot be found by thinking. */
export function answerOf(puzzle: PipesPuzzle): number[] | null {
  if (!answers.has(puzzle)) {
    const { done, masks } = solveByThinking(puzzle);
    answers.set(puzzle, done ? masks : null);
  }
  return answers.get(puzzle)!;
}

/** The locked pieces that lie wrong: what counts as a mistake, and what Check marks. */
function wrongLocks(puzzle: PipesPuzzle, board: PipesBoard): number[] {
  const answer = answerOf(puzzle);
  return answer ? board.flatMap((value, cell) => (isLocked(value) && maskOf(value) !== answer[cell] ? [cell] : [])) : [];
}

export const pipesRules: GameRules<PipesPuzzle, PipesBoard, PipesMove> = {
  createBoard: (puzzle) => [...puzzle.pieces],

  applyMove(_, board, move) {
    const value = board[move.cell];
    if (value === undefined) return null;
    let next = value;
    if (move.type === "lock") next = value ^ LOCK;
    else if (move.type === "set") next = move.mask | LOCK;
    else if (!isLocked(value)) next = turn(value);
    return next === value ? null : { board: board.with(move.cell, next) };
  },

  placeOf: ({ cell }) => String(cell),

  status: (puzzle, board) => (complete(puzzle, board.map(maskOf)) ? "won" : "playing"),

  violations: (puzzle, board) => wrongLocks(puzzle, board).length,

  wrongPlaces: (puzzle, board) => wrongLocks(puzzle, board).map(String),

  /** A wrong lock is put right first. Then the next piece the bot can tell from the right locks. */
  hint(puzzle, board) {
    const answer = answerOf(puzzle);
    if (!answer) return null;
    const [wrong] = wrongLocks(puzzle, board);
    if (wrong !== undefined) return { move: { cell: wrong, type: "set", mask: answer[wrong] }, reason: "fix" };
    const known = new Map(board.flatMap((value, cell) => (isLocked(value) ? [[cell, maskOf(value)] as const] : [])));
    const { steps } = solveByThinking(puzzle, known);
    // The step that leaves a piece only one way to lie is its last one. The first such piece that lies wrong is
    // taken, so a hint is never spent on a piece that is already right: everything settled before it lies right.
    const settled = steps.filter((s, i) => !steps.slice(i + 1).some((later) => later.cell === s.cell));
    const lies = (cell: number) => maskOf(board[cell]) !== answer[cell];
    const found = settled.find((s) => lies(s.cell));
    const cell = found?.cell ?? board.findIndex((_, i) => lies(i));
    if (cell < 0) return null;
    return {
      move: { cell, type: "set", mask: answer[cell] },
      reason: found?.way ?? "only",
      because: found?.because.map(String),
    };
  },

  solve(puzzle) {
    const answer = answerOf(puzzle);
    // not locked, so that the finished board shows the water
    return answer && [...answer];
  },
};
