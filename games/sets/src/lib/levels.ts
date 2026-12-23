/**
 * The released levels, one list per chapter; chapters differ in length. levels.json is made by levels.build.test.ts
 * and never changes afterwards: players' progress is stored under these ids.
 */
import type { Level, LevelKind } from "@game-center/puzzle-core/game";
import { COLORS, COUNTS, SYMBOLS, TEXTURES } from "./constants";
import data from "./levels.json";
import type { SetsPuzzle } from "./reason";
import { cardSignature } from "./solver";
import type { CardType } from "./types";

/** A card is four digits: symbol, color, texture, count, each the index in constants.ts. */
export interface StoredLevel {
  id: string;
  kind: string;
  target: number;
  timeLimit?: number;
  par: number;
  effort: number;
  cards: string[];
}

export function decodeCard(code: string): CardType {
  const [symbol, color, texture, count] = [...code].map(Number);
  const card = { symbol: SYMBOLS[symbol], color: COLORS[color], texture: TEXTURES[texture], count: COUNTS[count] };
  return { id: cardSignature(card), ...card };
}

export const setsLevels: Level<SetsPuzzle>[] = (data as StoredLevel[][])
  .flatMap((levels, i) => levels.map((level) => ({ level, chapter: i + 1 })))
  .map(({ level, chapter }, i) => ({
    id: level.id,
    n: i + 1,
    chapter,
    kind: level.kind as LevelKind,
    rules: { target: level.target, ...(level.timeLimit !== undefined && { timeLimit: level.timeLimit }) },
    par: level.par,
    effort: level.effort,
    puzzle: { cards: level.cards.map(decodeCard) },
  }));
