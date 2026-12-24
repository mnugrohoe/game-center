/** Trail for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import type { GameRules } from "@game-center/puzzle-core/game";
import {
  cellsOf, inOrder, joinedTo, linkOf, needOf, neighbours, nextStep, piecesOf, solveByThinking,
  type Link, type TrailLevelPuzzle,
} from "./reason";

/** The links drawn, in the order they were drawn. */
export type TrailBoard = Link[];

/** One drag, or one tap: lines taken away first, then lines drawn. */
export interface TrailMove {
  add: Link[];
  remove: Link[];
}

const answers = new WeakMap<TrailLevelPuzzle, ReadonlySet<Link> | null>();
/** The links of the one line, or null for a board that cannot be found by thinking. */
export function answerOf(puzzle: TrailLevelPuzzle): ReadonlySet<Link> | null {
  if (!answers.has(puzzle)) {
    const { links, done } = solveByThinking(puzzle);
    answers.set(puzzle, done ? new Set(links) : null);
  }
  return answers.get(puzzle)!;
}

export type Broken = "loop" | "order";

/** The cells of every piece that cannot be part of a line, and the rule the first one breaks. */
export function brokenOf(puzzle: TrailLevelPuzzle, board: TrailBoard): { cells: ReadonlySet<number>; pieces: number; kind: Broken | null } {
  const broken = piecesOf(puzzle, board).filter((piece) => piece.loop || !inOrder(puzzle, piece.cells));
  return {
    cells: new Set(broken.flatMap((piece) => piece.cells)),
    pieces: broken.length,
    kind: broken.length === 0 ? null : broken[0].loop ? "loop" : "order",
  };
}

/** Why a line cannot be drawn between two cells, or null when it can. */
export function refusal(puzzle: TrailLevelPuzzle, board: TrailBoard, a: number, b: number): "apart" | "full" | null {
  if (!neighbours(puzzle)[a]?.includes(b)) return "apart";
  const joined = joinedTo(puzzle.width * puzzle.height, board);
  return [a, b].some((cell) => joined[cell].length >= needOf(puzzle, cell)) ? "full" : null;
}

export const trailRules: GameRules<TrailLevelPuzzle, TrailBoard, TrailMove> = {
  createBoard: () => [],

  applyMove(puzzle, board, { add, remove }) {
    let next = board.filter((link) => !remove.includes(link));
    for (const link of add) {
      const [a, b] = cellsOf(link);
      if (!next.includes(link) && linkOf(a, b) === link && !refusal(puzzle, next, a, b)) next = [...next, link];
    }
    const same = next.length === board.length && next.every((link) => board.includes(link));
    return same ? null : { board: next };
  },

  placeOf: ({ add, remove }) => add[0] ?? remove[0],

  /** Taking lines away is correcting, not going on to another place. */
  samePlace: (last, { add, remove }) => add.length === 0 || remove.includes(last),

  status(puzzle, board) {
    const [piece, ...rest] = piecesOf(puzzle, board);
    const whole = rest.length === 0 && !piece.loop && piece.cells.length === puzzle.width * puzzle.height;
    return whole && inOrder(puzzle, piece.cells) ? "won" : "playing";
  },

  violations: (puzzle, board) => brokenOf(puzzle, board).pieces,

  wrongPlaces(puzzle, board) {
    const answer = answerOf(puzzle);
    return answer ? board.filter((link) => !answer.has(link)) : [];
  },

  hint(puzzle, board) {
    const [wrong] = trailRules.wrongPlaces(puzzle, board);
    if (wrong) return { move: { add: [], remove: [wrong] }, reason: "fixLink" };
    const step = nextStep(puzzle, board);
    if (step) return { move: { add: [step.link], remove: [] }, reason: step.reason, because: [String(step.cell)] };
    const missing = [...(answerOf(puzzle) ?? [])].find((link) => !board.includes(link));
    return missing ? { move: { add: [missing], remove: [] }, reason: "free" } : null;
  },

  solve(puzzle) {
    const answer = answerOf(puzzle);
    return answer && [...answer];
  },
};
