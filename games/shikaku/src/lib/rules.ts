/** Shikaku for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import type { GameRules } from "@game-center/puzzle-core/game";
import {
  boxKey, clueOf, covers, findSolutions, nextStep, overlaps,
  type Box, type ShikakuLevelPuzzle,
} from "./reason";

/** Draw a rectangle, which replaces what it covers, or take away every rectangle it touches. */
export interface ShikakuMove {
  box: Box;
  remove?: boolean;
}

const inside = ({ width, height }: ShikakuLevelPuzzle, { x, y, w, h }: Box): boolean =>
  [x, y, w, h].every(Number.isInteger) && x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= width && y + h <= height;

/** Why a rectangle breaks a rule: it needs exactly one number, equal to its size. */
export type Fault = "none" | "many" | "size";

export function faultOf({ clues }: ShikakuLevelPuzzle, box: Box): Fault | null {
  const inside = clues.filter((clue) => covers(box, clue.x, clue.y));
  if (inside.length !== 1) return inside.length === 0 ? "none" : "many";
  return inside[0].area === box.w * box.h ? null : "size";
}

/** Splits the board into rectangles that can stay and rectangles that must go. Earlier ones are kept first. */
function keepPossible(puzzle: ShikakuLevelPuzzle, board: Box[]): { kept: Box[]; wrong: Box[] } {
  const kept: Box[] = [];
  const wrong: Box[] = [];
  for (const box of board) {
    if (findSolutions(puzzle, [...kept, box], 1).length > 0) kept.push(box);
    else wrong.push(box);
  }
  return { kept, wrong };
}

export const shikakuRules: GameRules<ShikakuLevelPuzzle, Box[], ShikakuMove> = {
  createBoard: () => [],

  applyMove(puzzle, board, { box, remove }) {
    if (!inside(puzzle, box)) return null;
    const kept = board.filter((other) => !overlaps(other, box));
    if (remove) return kept.length < board.length ? { board: kept } : null;
    // One cell is never a rectangle: the smallest number is 2.
    if (box.w * box.h < 2 || board.some((other) => boxKey(other) === boxKey(box))) return null;
    return { board: [...kept, box] };
  },

  placeOf: ({ box }) => boxKey(box),

  /** Drawing over the last rectangle, or taking it away, is still correcting it. */
  samePlace(last, { box }) {
    const [x, y, w, h] = last.split("-").map(Number);
    return overlaps({ x, y, w, h }, box);
  },

  /** Every number has its rectangle, and together they fill the board without overlap. */
  status(puzzle, board) {
    const numbers = new Set(board.map((box) => clueOf(puzzle, box)));
    const whole =
      board.length === puzzle.clues.length &&
      numbers.size === puzzle.clues.length &&
      !numbers.has(-1) &&
      board.every((box, i) => board.slice(i + 1).every((other) => !overlaps(box, other)));
    return whole ? "won" : "playing";
  },

  /** Rectangles that do not hold exactly one number equal to their size. */
  violations: (puzzle, board) => board.filter((box) => clueOf(puzzle, box) < 0).length,

  wrongPlaces: (puzzle, board) => keepPossible(puzzle, board).wrong.map(boxKey),

  hint(puzzle, board) {
    const { kept, wrong } = keepPossible(puzzle, board);
    if (wrong.length > 0) return { move: { box: wrong[0], remove: true }, reason: "fix" };
    const step = nextStep(puzzle, kept);
    return step && { move: { box: step.box }, reason: step.reason, because: [boxKey(step.because)] };
  },

  solve(puzzle) {
    const [solution] = findSolutions(puzzle, [], 1);
    return solution ?? null;
  },
};
