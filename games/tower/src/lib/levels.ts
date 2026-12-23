/**
 * The released levels, one list per chapter; chapters differ in length. levels.json is made by levels.build.test.ts
 * and never changes afterwards: players' progress is stored under these ids.
 */
import type { Level, LevelKind } from "@game-center/puzzle-core/game";
import data from "./levels.json";
import type { TowerLevelPuzzle } from "./reason";

/** A row is one digit per slot, from the bottom to the top of the tower. */
export interface StoredLevel {
  id: string;
  kind: string;
  attempts: number;
  par: number;
  effort: number;
  colors: number;
  repeats: boolean;
  expected: number;
  answer: string;
  given: string[];
}

export const decodeRow = (code: string): number[] => [...code].map(Number);

export const towerLevels: Level<TowerLevelPuzzle>[] = (data as StoredLevel[][])
  .flatMap((levels, i) => levels.map((level) => ({ level, chapter: i + 1 })))
  .map(({ level, chapter }, i) => ({
    id: level.id,
    n: i + 1,
    chapter,
    kind: level.kind as LevelKind,
    rules: { attempts: level.attempts },
    par: level.par,
    effort: level.effort,
    puzzle: {
      slots: level.answer.length,
      colors: level.colors,
      repeats: level.repeats,
      expected: level.expected,
      answer: decodeRow(level.answer),
      given: level.given.map(decodeRow),
    },
  }));
