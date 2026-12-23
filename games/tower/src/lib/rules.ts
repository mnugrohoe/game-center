/** Tower for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import { mkRng, shuffle } from "@game-center/puzzle-core";
import type { GameRules } from "@game-center/puzzle-core/game";
import { completions, sameClue, type Row, type TowerLevelPuzzle } from "./reason";

export interface TowerBoard {
  /** The answer of this try: the level's answer with the colors mixed. */
  answer: Row;
  /** The given guesses first, then the player's. */
  rows: Row[];
  current: (number | null)[];
  /** Slots revealed by a hint. They stay filled in the next guess. */
  known: (number | null)[];
}

export type TowerMove =
  | { slot: number; color: number | null; known?: true }
  /** Copies an earlier guess into the current row. */
  | { row: Row }
  | { submit: true };

const isFull = (row: readonly (number | null)[]): row is Row => row.every((color) => color !== null);
const same = (a: readonly unknown[], b: readonly unknown[]): boolean => a.every((color, i) => color === b[i]);

export const guessesOf = (puzzle: TowerLevelPuzzle, { rows }: TowerBoard): number => rows.length - puzzle.given.length;

export const towerRules: GameRules<TowerLevelPuzzle, TowerBoard, TowerMove> = {
  /** Every try mixes the colors: just as hard, but the answer cannot be learned by heart. */
  createBoard({ slots, colors, answer, given }, _, seed) {
    const mixed = shuffle(Array.from({ length: colors }, (_, color) => color), mkRng(seed));
    const mix = (row: Row): Row => row.map((color) => mixed[color]);
    const empty = Array.from({ length: slots }, () => null);
    return { answer: mix(answer), rows: given.map(mix), current: empty, known: empty };
  },

  applyMove({ slots, colors }, board, move) {
    const { current, known, rows } = board;
    if ("submit" in move) {
      if (!isFull(current) || rows.some((row) => same(row, current))) return null;
      return { board: { ...board, rows: [...rows, current], current: known }, final: true };
    }
    if ("row" in move) {
      const copy = move.row.map((color, i) => known[i] ?? color);
      return same(copy, current) ? null : { board: { ...board, current: copy } };
    }
    const { slot, color } = move;
    if (slot < 0 || slot >= slots || (color !== null && (color < 0 || color >= colors))) return null;
    const put = (row: TowerBoard["current"]) => row.map((old, i) => (i === slot ? color : old));
    if (move.known) return { board: { ...board, current: put(current), known: put(known) } };
    return current[slot] === color ? null : { board: { ...board, current: put(current) } };
  },

  placeOf: (move) => ("slot" in move ? `slot-${move.slot}` : "row"),

  status(puzzle, board, { attempts }) {
    const used = guessesOf(puzzle, board);
    if (used > 0 && same(board.rows[board.rows.length - 1], board.answer)) return "won";
    return used >= (attempts ?? Infinity) ? "lost" : "playing";
  },

  violations: (puzzle, board) => Math.max(0, guessesOf(puzzle, board) - puzzle.expected),

  /** The earlier guesses whose clue the current row cannot fit any more. */
  wrongPlaces(puzzle, { rows, current, answer }) {
    // Any color may be tried, also twice, so the check does not use the "no repeats" rule.
    const guesses = completions({ ...puzzle, repeats: true }, current);
    return rows.flatMap((row, i) => (guesses.some((guess) => sameClue(guess, row, answer)) ? [] : [`row-${i}`]));
  },

  /** Reveals one slot. When the row is right already, it submits. */
  hint(_, { answer, current }) {
    const slot = answer.findIndex((color, i) => current[i] !== color);
    if (slot < 0) return { move: { submit: true }, reason: "submit" };
    return { move: { slot, color: answer[slot], known: true }, reason: "slot" };
  },

  solve: (_, board) => ({ ...board, rows: [...board.rows, board.answer], current: board.known }),
};
