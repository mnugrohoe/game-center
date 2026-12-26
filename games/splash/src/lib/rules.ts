/** Splash for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import type { GameRules } from "@game-center/puzzle-core/game";
import { solve as search, type Tap } from "./solve";
import { oneColor, pour, type SplashPuzzle } from "./splash";

export interface SplashBoard {
  cells: number[];
  taps: number;
  /** The last tapped cell, which Check marks. */
  last: number | null;
}

export type SplashMove = Tap;

const ways = new Map<string, Tap[] | null>();
/** The shortest way from a board, remembered: Check and Hint ask about the same one. */
export function wayFrom(puzzle: SplashPuzzle, cells: number[]): Tap[] | null {
  const key = `${puzzle.width}:${cells.join("")}`;
  if (!ways.has(key)) ways.set(key, search(puzzle, cells));
  return ways.get(key)!;
}

export const splashRules: GameRules<SplashPuzzle, SplashBoard, SplashMove> = {
  createBoard: (puzzle) => ({ cells: [...puzzle.cells], taps: 0, last: null }),

  applyMove(puzzle, { cells, taps }, { cell, color }) {
    if (cells[cell] === undefined || cells[cell] === color || color < 0 || color >= puzzle.colors) return null;
    return { board: { cells: pour(puzzle, cells, cell, color), taps: taps + 1, last: cell } };
  },

  placeOf: ({ cell }) => String(cell),

  countsAtOnce: true,

  /** A board of one color wins even on the last tap, or after it: Auto-solve may go past the limit. */
  status(_, { cells, taps }, { attempts }) {
    if (oneColor(cells)) return "won";
    return taps >= (attempts ?? Infinity) ? "lost" : "playing";
  },

  /** Every tap past the shortest way is a mistake. */
  violations: (puzzle, { taps }) => Math.max(0, taps - puzzle.shortest),

  /** The last tap, when the shortest way can no longer be met. */
  wrongPlaces(puzzle, { cells, taps, last }) {
    const way = wayFrom(puzzle, cells);
    return last !== null && way && taps + way.length > puzzle.shortest ? [String(last)] : [];
  },

  hint(puzzle, { cells, taps }) {
    const way = wayFrom(puzzle, cells);
    if (!way?.length) return null;
    return { move: way[0], reason: taps + way.length > puzzle.shortest ? "late" : "step" };
  },

  solve(puzzle, board) {
    const way = wayFrom(puzzle, board.cells);
    return (
      way &&
      way.reduce((now, tap) => ({ cells: pour(puzzle, now.cells, tap.cell, tap.color), taps: now.taps + 1, last: tap.cell }), board)
    );
  },
};
