/**
 * The released levels, one list per chapter; chapters differ in length. levels.json is made by levels.build.test.ts
 * and never changes afterwards: players' progress is stored under these ids.
 */
import type { Level, LevelKind } from "@game-center/puzzle-core/game";
import data from "./levels.json";
import type { Cage, Size } from "./grid";
import type { SudokuLevelPuzzle } from "./reason";

/** `cells` is the board row by row, one character per cell, 0 for an empty one. */
export interface StoredLevel {
  id: string;
  kind: string;
  timeLimit?: number;
  par: number;
  effort: number;
  cells: string;
  /** The rules of a variant. A cage is its sum followed by its cells. */
  regions?: string;
  diagonal?: boolean;
  cages?: number[][];
  thermos?: number[][];
  antiKnight?: boolean;
  antiKing?: boolean;
  marks?: SudokuLevelPuzzle["marks"];
}

export const puzzleOf = ({ cells, regions, diagonal, cages, thermos, antiKnight, antiKing, marks }: StoredLevel): SudokuLevelPuzzle => ({
  size: Math.sqrt(cells.length) as Size,
  givens: [...cells].map(Number),
  ...(regions && { regions: [...regions].map(Number) }),
  ...(diagonal && { diagonal }),
  ...(cages && { cages: cages.map(([sum, ...inside]): Cage => ({ sum, cells: inside })) }),
  ...(thermos && { thermos }),
  ...(antiKnight && { antiKnight }),
  ...(antiKing && { antiKing }),
  ...(marks && { marks }),
});

export const storedOf = ({ givens, regions, diagonal, cages, thermos, antiKnight, antiKing, marks }: SudokuLevelPuzzle) => ({
  cells: givens.join(""),
  ...(regions && { regions: regions.join("") }),
  ...(diagonal && { diagonal }),
  ...(cages && { cages: cages.map((cage) => [cage.sum, ...cage.cells]) }),
  ...(thermos && { thermos }),
  ...(antiKnight && { antiKnight }),
  ...(antiKing && { antiKing }),
  ...(marks && { marks }),
});

export const sudokuLevels: Level<SudokuLevelPuzzle>[] = (data as StoredLevel[][])
  .flatMap((levels, i) => levels.map((level) => ({ level, chapter: i + 1 })))
  .map(({ level, chapter }, i) => ({
    id: level.id,
    n: i + 1,
    chapter,
    kind: level.kind as LevelKind,
    rules: level.timeLimit === undefined ? {} : { timeLimit: level.timeLimit },
    par: level.par,
    effort: level.effort,
    puzzle: puzzleOf(level),
  }));
