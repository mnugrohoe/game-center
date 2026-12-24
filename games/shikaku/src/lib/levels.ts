/**
 * The released levels, one list per chapter; chapters differ in length. levels.json is made by levels.build.test.ts
 * and never changes after a release: players' progress is stored under these ids.
 */
import type { Level, LevelKind } from "@game-center/puzzle-core/game";
import data from "./levels.json";
import type { ShikakuLevelPuzzle } from "./reason";

/** Every number as [column, row, size]. */
export interface StoredLevel {
  id: string;
  kind: string;
  timeLimit?: number;
  par: number;
  effort: number;
  width: number;
  height: number;
  clues: number[][];
}

export const shikakuLevels: Level<ShikakuLevelPuzzle>[] = (data as StoredLevel[][])
  .flatMap((levels, i) => levels.map((level) => ({ level, chapter: i + 1 })))
  .map(({ level, chapter }, i) => ({
    id: level.id,
    n: i + 1,
    chapter,
    kind: level.kind as LevelKind,
    rules: level.timeLimit === undefined ? {} : { timeLimit: level.timeLimit },
    par: level.par,
    effort: level.effort,
    puzzle: { width: level.width, height: level.height, clues: level.clues.map(([x, y, area]) => ({ x, y, area })) },
  }));
