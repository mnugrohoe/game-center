/**
 * One attempt at one level. A pure reducer: every action carries the time it happened,
 * so tests and a future server can replay it.
 */
import type { GameRules, Level, LevelRules } from "./contract";
import { ADD_TIME_MS, noTools, TOOLS, type Tool, type ToolCounts } from "./economy";

export type Phase = "ready" | "playing" | "paused" | "won" | "lost";

export interface Session<B> {
  levelId: string;
  /** A mark of the puzzle this try is on, so that it is not resumed on another. Missing in older saves. */
  of?: string;
  board: B;
  past: B[];
  future: B[];
  phase: Phase;
  lostBy: "time" | "rules" | null;
  /** Play time up to `runningSince`. */
  elapsedMs: number;
  runningSince: number | null;
  extraMs: number;
  /** Added by the same tool on a level with a limited number of attempts. Missing in older saves. */
  extraAttempts?: number;
  /** Times a lost try was continued for gems. Missing in older saves. */
  playOns?: number;
  /** The player looked at the answer after a loss, so this try cannot go on. */
  answerSeen?: boolean;
  mistakes: number;
  /** The clock runs, but no move or tool has been used yet. Missing otherwise and in older saves. */
  untouched?: boolean;
  /** Broken rules already counted as mistakes. */
  settled: number;
  lastPlace: string | null;
  tools: ToolCounts;
}

export type Action<M> =
  | { type: "move"; move: M; now: number }
  | { type: "tool"; tool: Tool; now: number }
  | { type: "start" | "undo" | "redo" | "restart" | "pause" | "resume" | "showAnswer" | "playOn" | "tick"; now: number };

const MAX_PAST = 100;

/** A short hash (djb2) of a puzzle. */
const markOf = (puzzle: unknown): string => {
  let hash = 5381;
  for (const char of JSON.stringify(puzzle)) hash = ((hash * 33) ^ char.charCodeAt(0)) >>> 0;
  return hash.toString(36);
};

/** Whether a saved try belongs to this level as it is now: a level may be given another puzzle. */
export const isTryOf = (s: Session<unknown>, level: Level<unknown>): boolean =>
  s.levelId === level.id && (s.of === undefined || s.of === markOf(level.puzzle));

export function startSession<P, B, M>(rules: GameRules<P, B, M>, level: Level<P>, seed = 0): Session<B> {
  return {
    levelId: level.id,
    of: markOf(level.puzzle),
    board: rules.createBoard(level.puzzle, level.rules, seed),
    past: [],
    future: [],
    phase: "ready",
    lostBy: null,
    elapsedMs: 0,
    runningSince: null,
    extraMs: 0,
    mistakes: 0,
    settled: 0,
    lastPlace: null,
    tools: noTools(),
  };
}

/** No move or tool yet: there is nothing to save, and no play to count. */
export const isFresh = (s: Session<unknown>): boolean => s.phase === "ready" || s.untouched === true;

export const elapsedAt = (s: Session<unknown>, now: number): number =>
  s.elapsedMs + (s.runningSince === null ? 0 : Math.max(0, now - s.runningSince));

/** Milliseconds left, or null on a level without a time limit. */
export function remainingAt(s: Session<unknown>, level: Level<unknown>, now: number): number | null {
  if (level.rules.timeLimit === undefined) return null;
  return Math.max(0, level.rules.timeLimit * 1000 + s.extraMs - elapsedAt(s, now));
}

/** The level's rules for this try, with the attempts added by a tool. */
export const rulesOf = ({ extraAttempts = 0 }: Session<unknown>, { rules }: Level<unknown>): LevelRules =>
  rules.attempts === undefined ? rules : { ...rules, attempts: rules.attempts + extraAttempts };

const stopClock = <B>(s: Session<B>, now: number): Session<B> => ({
  ...s,
  elapsedMs: elapsedAt(s, now),
  runningSince: null,
});

/** What to store: never a running clock, so closing the tab costs no time. */
export const toSaved = <B>(s: Session<B>, now: number): Session<B> =>
  s.phase === "playing" ? { ...stopClock(s, now), phase: "paused" } : s;

/** Whether a lost try can go on with more of what ran out. */
export function canPlayOn(s: Session<unknown>, level: Level<unknown>): boolean {
  const { timeLimit, attempts } = level.rules;
  if ((timeLimit ?? attempts) === undefined || s.answerSeen || s.phase !== "lost") return false;
  return s.lostBy === (timeLimit === undefined ? "rules" : "time");
}

/** Sixty more seconds, or one more attempt, and the try goes on. */
const extend = <B>(s: Session<B>, level: Level<unknown>, now: number): Session<B> => ({
  ...s,
  ...(level.rules.timeLimit === undefined ? { extraAttempts: (s.extraAttempts ?? 0) + 1 } : { extraMs: s.extraMs + ADD_TIME_MS }),
  phase: "playing",
  lostBy: null,
  runningSince: s.runningSince ?? now,
});

/** Whether a level has a use for the tool at all; one without is not shown. */
export const hasTool = (level: Level<unknown>, tool: Tool): boolean =>
  tool !== "time" || (level.rules.timeLimit ?? level.rules.attempts) !== undefined;

/** Whether a tool can do something now. Ask before taking it from the bag. */
export function canUse(s: Session<unknown>, level: Level<unknown>, tool: Tool): boolean {
  if (tool === "time") {
    if (!hasTool(level, tool) || s.answerSeen) return false;
    // Once per try, except in the sandbox.
    if (!level.rules.unlimited && s.tools.time > 0) return false;
    return s.phase === "playing" || canPlayOn(s, level);
  }
  return s.phase === "ready" || s.phase === "playing";
}

/**
 * The tool that really worked between two states, or null. Take it from the bag only then:
 * a tool pressed at the moment the time runs out loses the level without being used.
 */
export const usedTool = (before: Session<unknown>, after: Session<unknown>): Tool | null =>
  TOOLS.find((tool) => after.tools[tool] > before.tools[tool]) ?? null;

/** Returns the same object when the action does nothing. */
export function reduce<P, B, M>(
  rules: GameRules<P, B, M>,
  level: Level<P>,
  state: Session<B>,
  action: Action<M>,
): Session<B> {
  const { now } = action;
  if (action.type === "restart") return startSession(rules, level, now);

  // Time runs out before anything else can happen.
  if (state.phase === "playing" && remainingAt(state, level, now) === 0) {
    // Exactly the limit, even when the device slept past it, so Add time always gives its full time.
    const elapsedMs = (level.rules.timeLimit ?? 0) * 1000 + state.extraMs;
    return { ...state, elapsedMs, runningSince: null, phase: "lost", lostBy: "time", untouched: undefined };
  }

  const run = (s: Session<B>): Session<B> =>
    s.phase === "ready" ? { ...s, phase: "playing", runningSince: now } : { ...s, untouched: undefined };
  const judge = (s: Session<B>): Session<B> => {
    const status = rules.status(level.puzzle, s.board, rulesOf(s, level));
    if (status === "playing") return s;
    return { ...stopClock(s, now), phase: status, lostBy: status === "lost" ? "rules" : null };
  };
  const place = (s: Session<B>, board: B, final = false): Session<B> => ({
    ...s,
    board,
    past: final ? [] : [...s.past, s.board].slice(-MAX_PAST),
    future: [],
  });
  /** Count rules the player left broken before going on to another place. */
  const settle = (s: Session<B>, move: M): Session<B> => {
    const next = rules.placeOf(move);
    const last = s.lastPlace;
    if (last === null || last === next || rules.samePlace?.(last, move)) return { ...s, lastPlace: next };
    const broken = rules.violations(level.puzzle, s.board);
    return { ...s, lastPlace: next, settled: broken, mistakes: s.mistakes + (broken > s.settled ? 1 : 0) };
  };
  const active = state.phase === "ready" || state.phase === "playing";

  switch (action.type) {
    case "start":
      return state.phase === "ready" ? { ...state, phase: "playing", runningSince: now, untouched: true } : state;
    case "move": {
      if (!active) return state;
      const result = rules.applyMove(level.puzzle, state.board, action.move, rulesOf(state, level));
      if (!result) return state;
      const next = place(settle(run(state), action.move), result.board, result.final);
      if (!result.final && !rules.countsAtOnce) return judge(next);
      // A final move cannot be corrected, and some games never correct one: what it broke counts at once.
      const broken = rules.violations(level.puzzle, result.board);
      return judge({ ...next, lastPlace: null, settled: broken, mistakes: next.mistakes + (broken > next.settled ? 1 : 0) });
    }
    case "undo":
    case "redo": {
      const from = action.type === "undo" ? state.past : state.future;
      if (!active || from.length === 0) return state;
      const board = from[from.length - 1];
      const rest = from.slice(0, -1);
      return judge({
        ...state,
        board,
        past: action.type === "undo" ? rest : [...state.past, state.board],
        future: action.type === "undo" ? [...state.future, state.board] : rest,
        lastPlace: null,
        settled: rules.violations(level.puzzle, board),
      });
    }
    case "pause":
      return state.phase === "playing" ? { ...stopClock(state, now), phase: "paused" } : state;
    case "resume":
      return state.phase === "paused" ? { ...state, phase: "playing", runningSince: now } : state;
    case "showAnswer":
      return state.phase === "lost" && !state.answerSeen ? { ...state, answerSeen: true } : state;
    case "tool": {
      const { tool } = action;
      if (!canUse(state, level, tool)) return state;
      const used = { ...run(state), tools: { ...state.tools, [tool]: state.tools[tool] + 1 } };
      if (tool === "check") return used;
      if (tool === "time") return extend(used, level, now);
      if (tool === "solve") {
        const board = rules.solve(level.puzzle, state.board);
        return board ? judge(place(used, board)) : state;
      }
      const hint = rules.hint(level.puzzle, state.board);
      const result = hint && rules.applyMove(level.puzzle, state.board, hint.move, rulesOf(state, level));
      if (!result) return state;
      const next = { ...place(used, result.board, result.final), lastPlace: null };
      return judge({ ...next, settled: rules.violations(level.puzzle, result.board) });
    }
    case "playOn":
      return canPlayOn(state, level) ? extend({ ...state, playOns: (state.playOns ?? 0) + 1 }, level, now) : state;
    case "tick":
      return state;
  }
}
