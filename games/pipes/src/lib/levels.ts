/**
 * The levels, one list per chapter; chapters differ in length. levels.json is made by levels.build.test.ts
 * and may be made again: players' progress is stored under these ids.
 */
import type { Level, LevelKind } from "@game-center/puzzle-core/game";
import data from "./levels.json";
import type { PipesPuzzle } from "./pipes";

export interface StoredLevel extends PipesPuzzle {
  id: string;
  kind: string;
  timeLimit?: number;
  par: number;
  effort: number;
}

export const pipesLevels: Level<PipesPuzzle>[] = (data as unknown as StoredLevel[][])
  .flatMap((levels, i) => levels.map((level) => ({ level, chapter: i + 1 })))
  .map(({ level, chapter }, i) => ({
    id: level.id,
    n: i + 1,
    chapter,
    kind: level.kind as LevelKind,
    rules: level.timeLimit === undefined ? {} : { timeLimit: level.timeLimit },
    par: level.par,
    effort: level.effort,
    puzzle: { width: level.width, height: level.height, source: level.source, pieces: level.pieces },
  }));
