/** Trail for the shared engine: packages/puzzle-core/src/game/contract.ts. */
import type { GameRules } from "@game-center/puzzle-core/game";
import {
  cellsOf, inOrder, joinedTo, lineOf, linkOf, linksOf, needOf, neighbours, nextStep, piecesOf, solveByThinking,
  type Link, type Piece, type TrailLevelPuzzle,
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

/** early: the first and the last number are joined, in order, while cells are still left over. */
export type Broken = "loop" | "order" | "early";

/** The cells of every piece that cannot be part of a line, and the rule the first one breaks. */
export function brokenOf(puzzle: TrailLevelPuzzle, board: TrailBoard): { cells: ReadonlySet<number>; pieces: number; kind: Broken | null } {
  const broken = piecesOf(puzzle, board).filter((piece) => piece.loop || !inOrder(puzzle, piece.cells));
  const kindOf = ({ loop, cells }: Piece): Broken => {
    if (loop) return "loop";
    const found = cells.map((cell) => puzzle.numbers.indexOf(cell)).filter((i) => i >= 0);
    const step = found[1] - found[0];
    const inTurn = Math.abs(step) === 1 && found.every((n, i) => i === 0 || n - found[i - 1] === step);
    return inTurn ? "early" : "order";
  };
  return {
    cells: new Set(broken.flatMap((piece) => piece.cells)),
    pieces: broken.length,
    kind: broken.length === 0 ? null : kindOf(broken[0]),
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

  /** A move that takes a line away is correcting, not going on to another place. */
  samePlace: (_, { remove }) => remove.length > 0,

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

  /** The player draws from number 1, so a hint goes on from the end of the line, or rubs out what left the answer. */
  hint(puzzle, board) {
    const answer = answerOf(puzzle);
    if (!answer) return null;
    const path = lineOf(puzzle, [...answer]);
    const line = lineOf(puzzle, board);
    let right = 1;
    while (right < line.length && line[right] === path[right]) right++;
    const keep = linksOf(path.slice(0, right));
    const extra = board.filter((link) => !keep.includes(link));
    if (extra.length > 0) {
      const off = right < line.length ? [line[right - 1], line[right]] : cellsOf(extra[0]);
      return { move: { add: [], remove: extra }, reason: "fixLink", because: off.map(String) };
    }
    if (right === path.length) return null;
    const link = linkOf(path[right - 1], path[right]);
    const move = { add: [link], remove: [] };
    const step = nextStep(puzzle, board, link);
    return step ? { move, reason: step.reason, because: [String(step.cell)] } : { move, reason: "free" };
  },

  solve(puzzle) {
    const answer = answerOf(puzzle);
    return answer && [...answer];
  },
};
