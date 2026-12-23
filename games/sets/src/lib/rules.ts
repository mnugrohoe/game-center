/** Sets for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import type { GameRules } from "@game-center/puzzle-core/game";
import { allSets, differenceOf, keyOf, setsLeft, type SetsPuzzle, type Triple } from "./reason";
import { isValidSet } from "./validator";

export interface SetsBoard {
  /** Places picked now, at most two: the third card submits. */
  picked: number[];
  found: Triple[];
  /** Submitted cards that were no Set. */
  wrong: number;
  /** The last three submitted cards, for the board to answer. "again" = found before, no mistake. */
  last: { cards: Triple; result: "found" | "wrong" | "again" } | null;
}

/** Taps one card: picks it, or puts it back. A hint picks several at once. */
export type SetsMove = { tap: number } | { pick: number[] };

const sorted = (cards: readonly number[]): Triple => [...cards].sort((a, b) => a - b) as Triple;

export const setsRules: GameRules<SetsPuzzle, SetsBoard, SetsMove> = {
  createBoard: () => ({ picked: [], found: [], wrong: 0, last: null }),

  applyMove({ cards }, board, move) {
    if ("tap" in move && !cards[move.tap]) return null;
    const picked =
      "pick" in move
        ? move.pick
        : board.picked.includes(move.tap)
          ? board.picked.filter((place) => place !== move.tap)
          : [...board.picked, move.tap];
    if (picked.length < 3) return { board: { ...board, picked, last: null } };

    const triple = sorted(picked);
    const next = { ...board, picked: [] };
    if (!isValidSet(triple.map((place) => cards[place]))) {
      return { board: { ...next, wrong: board.wrong + 1, last: { cards: triple, result: "wrong" } }, final: true };
    }
    if (board.found.some((known) => keyOf(known) === keyOf(triple))) {
      return { board: { ...next, last: { cards: triple, result: "again" } }, final: true };
    }
    return { board: { ...next, found: [...board.found, triple], last: { cards: triple, result: "found" } }, final: true };
  },

  placeOf: (move) => ("tap" in move ? String(move.tap) : move.pick.join("-")),

  status: ({ cards }, { found }, { target }) => (found.length >= (target ?? allSets(cards).length) ? "won" : "playing"),

  violations: (_, { wrong }) => wrong,

  /** Cards that are in no Set the player still has to find. */
  wrongPlaces(puzzle, { found }) {
    const useful = new Set(setsLeft(puzzle, found).flat());
    return puzzle.cards.flatMap((_, place) => (useful.has(place) ? [] : [String(place)]));
  },

  /** Picks two cards of a Set, so the player still finds the third. With those two picked it takes the third as well. */
  hint(puzzle, { picked, found }) {
    const left = setsLeft(puzzle, found);
    if (left.length === 0) return null;
    const triple = left.find((set) => picked.every((place) => set.includes(place))) ?? left[0];
    const kept = picked.filter((place) => triple.includes(place));
    const rest = triple.filter((place) => !kept.includes(place));
    const pick = kept.length === 2 ? [...kept, ...rest] : [...kept, ...rest].slice(0, 2);
    return { move: { pick }, reason: pick.length === 3 ? "third" : `differ${differenceOf(puzzle.cards, triple)}` };
  },

  solve: ({ cards }, board) => ({ ...board, picked: [], found: allSets(cards), last: null }),
};
