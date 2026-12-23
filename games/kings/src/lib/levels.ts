/**
 * The released levels, one list per chapter; chapters differ in length. levels.json is made by levels.build.test.ts
 * and never changes afterwards: players' progress is stored under these ids.
 */
import type { Level, LevelKind } from "@game-center/puzzle-core/game";
import data from "./levels.json";
import type { KingsLevelPuzzle } from "./reason";

/** One string per row, one digit per cell: the region. */
export interface StoredLevel {
  id: string;
  kind: string;
  timeLimit?: number;
  par: number;
  effort: number;
  regions: string[];
}

export const kingsLevels: Level<KingsLevelPuzzle>[] = (data as StoredLevel[][])
  .flatMap((levels, i) => levels.map((level) => ({ level, chapter: i + 1 })))
  .map(({ level, chapter }, i) => ({
    id: level.id,
    n: i + 1,
    chapter,
    kind: level.kind as LevelKind,
    rules: level.timeLimit === undefined ? {} : { timeLimit: level.timeLimit },
    par: level.par,
    effort: level.effort,
    puzzle: { size: level.regions.length, regions: level.regions.map((row) => [...row].map(Number)) },
  }));
