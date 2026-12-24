/** Every number of the score, coins, gems, and tools. Tune the game here. */
import type { RngFn } from "../types";
import type { LevelKind } from "./contract";

export const TOOLS = ["hint", "check", "time", "solve"] as const;
export type Tool = (typeof TOOLS)[number];
export type ToolCounts = Record<Tool, number>;

export const TOOL_PRICE: ToolCounts = { hint: 200, check: 150, time: 250, solve: 5000 };
/** Percent. Adds up to 100. */
export const TOOL_DROP: ToolCounts = { hint: 60, check: 25, time: 14, solve: 1 };

export const ADD_TIME_MS = 60_000;

export const COINS = { win: 10, boss: 50, star: 5 } as const;

/** Gems are the rare currency: earned by these only, and spent on playing on. */
export const GEMS = { boss: 3, perfectChapter: 10 } as const;
export const PLAY_ON_GEMS = 3;

/** The gift for each new level won in a row. After the last step the track starts again. */
export const STREAK: readonly { tool?: Tool; gems?: number }[] = [
  { tool: "hint" }, { tool: "check" }, { tool: "hint" }, { tool: "time" }, { gems: 3 },
];

export const SCORE = {
  base: 400,
  speed: 600,
  /** Full speed points up to par, none from par * slowest. */
  slowest: 4,
  mistake: 50,
  tool: { hint: 150, check: 75, time: 150, solve: 0 } satisfies ToolCounts,
  min: 100,
  twoStars: 600,
  threeStars: 850,
} as const;

export const noTools = (): ToolCounts => ({ hint: 0, check: 0, time: 0, solve: 0 });

export interface Performance {
  elapsedMs: number;
  parSeconds: number;
  mistakes: number;
  tools: ToolCounts;
}

export function scoreOf({ elapsedMs, parSeconds, mistakes, tools }: Performance): number {
  const ratio = elapsedMs / 1000 / parSeconds;
  const speed = Math.max(0, Math.min(1, (SCORE.slowest - ratio) / (SCORE.slowest - 1)));
  const spent = TOOLS.reduce((sum, tool) => sum + tools[tool] * SCORE.tool[tool], 0);
  return Math.max(SCORE.min, Math.round(SCORE.base + SCORE.speed * speed - mistakes * SCORE.mistake - spent));
}

export function starsOf(score: number, tools: ToolCounts): 1 | 2 | 3 {
  if (tools.solve > 0 || score < SCORE.twoStars) return 1;
  return score < SCORE.threeStars ? 2 : 3;
}

export const winCoins = (kind: LevelKind): number => (kind === "boss" ? COINS.boss : COINS.win);
export const dropsTool = (kind: LevelKind): boolean => kind !== "normal";

export function rollTool(rng: RngFn): Tool {
  let pick = rng() * 100;
  for (const tool of TOOLS) {
    pick -= TOOL_DROP[tool];
    if (pick < 0) return tool;
  }
  return "hint";
}
