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

export type Conflict = "row" | "column" | "region" | "touch";

/** The kings that attack each other, and the rule the first pair breaks. */
export function conflictsOf(puzzle: KingsLevelPuzzle, marks: Marks): { kings: ReadonlySet<string>; pairs: number; kind: Conflict | null } {
  const kings = kingsOn(marks);
  const pairs = kings.flatMap((king, i) =>
    kings.slice(i + 1).filter((other) => attacks(puzzle, king, other)).map((other): [Cell, Cell] => [king, other]),
  );
  const kindOf = ([[r1, c1], [r2, c2]]: [Cell, Cell]): Conflict =>
    r1 === r2 ? "row" : c1 === c2 ? "column" : puzzle.regions[r1][c1] === puzzle.regions[r2][c2] ? "region" : "touch";
  return { kings: new Set(pairs.flat().map(placeKey)), pairs: pairs.length, kind: pairs.length > 0 ? kindOf(pairs[0]) : null };
}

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
  violations: (puzzle, board) => conflictsOf(puzzle, board).pairs,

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
