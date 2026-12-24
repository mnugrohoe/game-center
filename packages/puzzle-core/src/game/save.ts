/**
 * Progress, wallet, and bag as plain JSON, ready to sync:
 * merge(a, b) = merge(b, a), and merging the same data twice changes nothing.
 */
import type { RngFn } from "../types";
import type { Level } from "./contract";
import {
  COINS, dropsTool, GEMS, noTools, PLAY_ON_GEMS, rollTool, scoreOf, starsOf, STREAK, TOOL_PRICE, TOOLS, winCoins, type Tool,
  type ToolCounts,
} from "./economy";
import type { Session } from "./session";

export interface LevelResult {
  stars: number;
  score: number;
  /** Null when the level was only ever won with Auto-solve. */
  bestMs: number | null;
  wins: number;
  /** For correcting the bot's difficulty later. */
  plays: number;
  losses: number;
  toolsUsed: number;
}

export interface LedgerEntry {
  id: string;
  at: number;
  coins: number;
  gems?: number;
  tools?: Partial<ToolCounts>;
}

/** New levels won in a row, over all games. */
export interface Streak {
  at: number;
  count: number;
  /** What the last loss ended: playing on in that try brings it back. */
  broken?: { levelId: string; count: number };
}

export interface SavedSession {
  at: number;
  /** Null after the level is finished or left. */
  session: Session<unknown> | null;
}

export interface SaveData {
  version: 1;
  levels: Record<string, LevelResult>;
  ledger: Record<string, LedgerEntry>;
  /** One unfinished level per game. */
  sessions: Record<string, SavedSession>;
  /** Missing in older saves. */
  streak?: Streak;
}

export interface Reward {
  stars: number;
  score: number;
  coins: number;
  tool: Tool | null;
  gems: number;
  /** The streak this win reached, or null for a level that was won before. */
  streak: number | null;
  streakTool: Tool | null;
}

export const emptySave = (): SaveData => ({ version: 1, levels: {}, ledger: {}, sessions: {} });

const emptyResult = (): LevelResult => ({
  stars: 0, score: 0, bestMs: null, wins: 0, plays: 0, losses: 0, toolsUsed: 0,
});

export const resultOf = (save: SaveData, levelId: string): LevelResult => save.levels[levelId] ?? emptyResult();
export const isWon = (save: SaveData, levelId: string): boolean => resultOf(save, levelId).wins > 0;

export function isOpen(save: SaveData, levels: readonly Level<unknown>[], n: number): boolean {
  return n === 1 || (n <= levels.length && isWon(save, levels[n - 2].id));
}

export function walletOf(save: SaveData): { coins: number; gems: number; tools: ToolCounts } {
  const tools = noTools();
  let coins = 0;
  let gems = 0;
  for (const entry of Object.values(save.ledger)) {
    coins += entry.coins;
    gems += entry.gems ?? 0;
    for (const tool of TOOLS) tools[tool] += entry.tools?.[tool] ?? 0;
  }
  // Two devices can spend the same coins while offline; never show less than nothing.
  for (const tool of TOOLS) tools[tool] = Math.max(0, tools[tool]);
  return { coins: Math.max(0, coins), gems: Math.max(0, gems), tools };
}

const withResult = (save: SaveData, id: string, change: Partial<LevelResult>): SaveData => ({
  ...save,
  levels: { ...save.levels, [id]: { ...resultOf(save, id), ...change } },
});

const withEntry = (save: SaveData, entry: LedgerEntry): SaveData =>
  save.ledger[entry.id] ? save : { ...save, ledger: { ...save.ledger, [entry.id]: entry } };

export const withSession = (save: SaveData, gameId: string, saved: SavedSession): SaveData => ({
  ...save,
  sessions: { ...save.sessions, [gameId]: saved },
});

export const recordPlay = (save: SaveData, levelId: string): SaveData =>
  withResult(save, levelId, { plays: resultOf(save, levelId).plays + 1 });

/** A loss on a level not yet won ends the streak. */
export function recordLoss(save: SaveData, levelId: string, now: number): SaveData {
  const next = withResult(save, levelId, { losses: resultOf(save, levelId).losses + 1 });
  if (isWon(save, levelId)) return next;
  const count = save.streak?.count ?? 0;
  return { ...next, streak: { at: now, count: 0, ...(count > 0 ? { broken: { levelId, count } } : {}) } };
}

/** A lost try that goes on has not ended the streak after all. */
export function keepStreak(save: SaveData, levelId: string, now: number): SaveData {
  const broken = save.streak?.broken;
  return broken?.levelId === levelId ? { ...save, streak: { at: now, count: broken.count } } : save;
}

/** Pays for going on after a loss. Null when there are not enough gems. */
export function payPlayOn(save: SaveData, id: string, now: number): SaveData | null {
  if (walletOf(save).gems < PLAY_ON_GEMS) return null;
  return withEntry(save, { id: `playon:${id}`, at: now, coins: 0, gems: -PLAY_ON_GEMS });
}

/** Rewards have ids made from the level, so a win can never pay twice. */
export function recordWin(
  save: SaveData,
  level: Level<unknown>,
  session: Session<unknown>,
  now: number,
  rng: RngFn,
  /** The ids of the level's chapter, for the gift for a perfect one. */
  chapter: readonly string[] = [],
): { save: SaveData; reward: Reward } {
  const before = resultOf(save, level.id);
  const score = scoreOf({
    elapsedMs: session.elapsedMs, parSeconds: level.par, mistakes: session.mistakes,
    // Playing on costs points like the Add time tool.
    tools: { ...session.tools, time: session.tools.time + (session.playOns ?? 0) },
  });
  const stars = starsOf(score, session.tools);
  const bestMs = session.tools.solve > 0 ? before.bestMs : Math.min(before.bestMs ?? Infinity, session.elapsedMs);

  let next = withResult(save, level.id, {
    stars: Math.max(before.stars, stars),
    score: Math.max(before.score, score),
    bestMs,
    wins: before.wins + 1,
    toolsUsed: before.toolsUsed + TOOLS.reduce((sum, tool) => sum + session.tools[tool], 0),
  });
  let coins = 0;
  let gems = 0;
  const pay = (entry: LedgerEntry): boolean => {
    if (next.ledger[entry.id]) return false;
    next = withEntry(next, entry);
    coins += entry.coins;
    gems += entry.gems ?? 0;
    return true;
  };

  pay({ id: `win:${level.id}`, at: now, coins: winCoins(level.kind) });
  for (let star = 1; star <= stars; star++) pay({ id: `star:${level.id}:${star}`, at: now, coins: COINS.star });
  let tool: Tool | null = null;
  if (dropsTool(level.kind)) {
    const drop = rollTool(rng);
    if (pay({ id: `drop:${level.id}`, at: now, coins: 0, tools: { [drop]: 1 } })) tool = drop;
  }
  if (level.kind === "boss") pay({ id: `gems:${level.id}`, at: now, coins: 0, gems: GEMS.boss });
  if (chapter.length > 0 && chapter.every((id) => resultOf(next, id).stars === 3))
    pay({ id: `gems:chapter:${chapter[0]}`, at: now, coins: 0, gems: GEMS.perfectChapter });

  let streak: number | null = null;
  let streakTool: Tool | null = null;
  if (before.wins === 0) {
    streak = (next.streak?.count ?? 0) + 1;
    next = { ...next, streak: { at: now, count: streak } };
    const gift = STREAK[(streak - 1) % STREAK.length];
    const paid = pay({
      id: `streak:${level.id}`, at: now, coins: 0,
      ...(gift.gems ? { gems: gift.gems } : {}), ...(gift.tool ? { tools: { [gift.tool]: 1 } } : {}),
    });
    if (paid) streakTool = gift.tool ?? null;
  }
  return { save: next, reward: { stars, score, coins, tool, gems, streak, streakTool } };
}

/** Null when there are not enough coins. `id` must be unique, for example a UUID. */
export function buyTool(save: SaveData, tool: Tool, id: string, now: number): SaveData | null {
  if (walletOf(save).coins < TOOL_PRICE[tool]) return null;
  return withEntry(save, { id: `buy:${id}`, at: now, coins: -TOOL_PRICE[tool], tools: { [tool]: 1 } });
}

/** Null when the bag has none. */
export function spendTool(save: SaveData, tool: Tool, id: string, now: number): SaveData | null {
  if (walletOf(save).tools[tool] < 1) return null;
  return withEntry(save, { id: `use:${id}`, at: now, coins: 0, tools: { [tool]: -1 } });
}

function mergeBy<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T): Record<string, T> {
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = key in a ? pick(a[key], value) : value;
  return out;
}

/** The same choice whichever side is asked first. */
const tieBreak = <T>(x: T, y: T): T => (JSON.stringify(x) <= JSON.stringify(y) ? x : y);

export function mergeSaves(a: SaveData, b: SaveData): SaveData {
  const [x, y] = [a.streak, b.streak];
  const streak = !x ? y : !y ? x : x.at === y.at ? tieBreak(x, y) : x.at > y.at ? x : y;
  return {
    ...(streak ? { streak } : {}),
    version: 1,
    levels: mergeBy(a.levels, b.levels, (x, y) => ({
      stars: Math.max(x.stars, y.stars),
      score: Math.max(x.score, y.score),
      bestMs: x.bestMs === null ? y.bestMs : y.bestMs === null ? x.bestMs : Math.min(x.bestMs, y.bestMs),
      wins: Math.max(x.wins, y.wins),
      plays: Math.max(x.plays, y.plays),
      losses: Math.max(x.losses, y.losses),
      toolsUsed: Math.max(x.toolsUsed, y.toolsUsed),
    })),
    // The same reward earned on two devices: the first one counts.
    ledger: mergeBy(a.ledger, b.ledger, (x, y) => (x.at === y.at ? tieBreak(x, y) : x.at < y.at ? x : y)),
    sessions: mergeBy(a.sessions, b.sessions, (x, y) => (x.at === y.at ? tieBreak(x, y) : x.at > y.at ? x : y)),
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Null when the text is not a save of this version. */
export function parseSave(text: string): SaveData | null {
  try {
    const data: unknown = JSON.parse(text);
    if (!isRecord(data) || data.version !== 1) return null;
    if (!isRecord(data.levels) || !isRecord(data.ledger) || !isRecord(data.sessions)) return null;
    return data as unknown as SaveData;
  } catch {
    return null;
  }
}
