/**
 * What a game supplies to the shared engine. See docs/DESIGN.md.
 * Boards and moves are plain JSON: the engine saves and compares them.
 */

export type LevelKind = "normal" | "bonus" | "boss";

/** Extra rules a single level can add. */
export interface LevelRules {
  /** Seconds. The clock counts down and the level is lost at zero. */
  timeLimit?: number;
  attempts?: number;
  target?: number;
  /** Sandbox only: tools that work once per try work again and again. */
  unlimited?: boolean;
}

export interface Level<P> {
  /** Stable forever, for example "orbit-001". Progress is stored under it. */
  id: string;
  n: number;
  chapter: number;
  kind: LevelKind;
  rules: LevelRules;
  /** Bot estimate of a normal solving time, in seconds. */
  par: number;
  /** Bot effort: the sum of the cost of every step. */
  effort: number;
  puzzle: P;
}

export interface MoveResult<B> {
  board: B;
  /** A final move (a submitted guess, a found set) cannot be undone. */
  final?: boolean;
}

export interface Hint<M> {
  move: M;
  /** Why this step is right. The game translates it. */
  reason: string;
  /** The places that force this step, named like placeOf. Left out when no few places explain it. */
  because?: string[];
}

/** The rules of one game: pure functions, no React and no clock. */
export interface GameRules<P, B, M> {
  /** `seed` is different for every try, for a game that mixes something each time. Most games ignore it. */
  createBoard(puzzle: P, rules: LevelRules, seed: number): B;
  /** The new board, or null when the move is not allowed or changes nothing. */
  applyMove(puzzle: P, board: B, move: M, rules: LevelRules): MoveResult<B> | null;
  /** The place a move works on. Going on to another place settles the previous one. */
  placeOf(move: M): string;
  /** For a game where another move can still be work on the last place, such as a rectangle drawn over it. */
  samePlace?(last: string, move: M): boolean;
  /**
   * For a game where no move is work on the one before it, such as a limited number of taps: a rule a move breaks
   * counts at once, though the move can still be undone.
   */
  countsAtOnce?: true;
  /** Judged by the rules only, never by comparing with a stored solution. */
  status(puzzle: P, board: B, rules: LevelRules): "playing" | "won" | "lost";
  /** Number of rules broken on the board right now. */
  violations(puzzle: P, board: B): number;
  /** What Check marks: places the player must change, or cannot use any more. Empty = fine. */
  wrongPlaces(puzzle: P, board: B): string[];
  /** One correct step from this board; it corrects a wrong place first. */
  hint(puzzle: P, board: B): Hint<M> | null;
  /** The finished board. */
  solve(puzzle: P, board: B): B | null;
}
