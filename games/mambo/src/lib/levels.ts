/**
 * The released levels. levels.json is made by levels.build.test.ts and never changes afterwards:
 * players' progress is stored under these ids.
 */
import type { Level, LevelKind } from "@game-center/puzzle-core/game";
import type { MamboCellValue, MamboConstraint } from "../types";
import data from "./levels.json";
import type { MamboLevelPuzzle } from "./reason";

export const CHAPTER_SIZE = 20;

/** Compact form: one string per row, 0 = empty, 1 = sun, 2 = moon. A link is "r1 c1 = r2 c2". */
export interface StoredLevel {
  id: string;
  kind: string;
  timeLimit?: number;
  par: number;
  effort: number;
  grid: string[];
  links: string[];
}

export function encodePuzzle({ grid, constraints }: MamboLevelPuzzle): Pick<StoredLevel, "grid" | "links"> {
  return {
    grid: grid.map((row) => row.join("")),
    links: constraints.map((k) => `${k.r1} ${k.c1} ${k.type} ${k.r2} ${k.c2}`),
  };
}

export function decodePuzzle({ grid, links }: Pick<StoredLevel, "grid" | "links">): MamboLevelPuzzle {
  return {
    size: grid.length,
    grid: grid.map((row) => [...row].map((v) => Number(v) as MamboCellValue)),
    constraints: links.map((link): MamboConstraint => {
      const [r1, c1, type, r2, c2] = link.split(" ");
      return { r1: Number(r1), c1: Number(c1), r2: Number(r2), c2: Number(c2), type: type === "=" ? "=" : "x" };
    }),
  };
}

export const mamboLevels: Level<MamboLevelPuzzle>[] = (data as StoredLevel[]).map((level, i) => ({
  id: level.id,
  n: i + 1,
  chapter: Math.floor(i / CHAPTER_SIZE) + 1,
  kind: level.kind as LevelKind,
  rules: level.timeLimit === undefined ? {} : { timeLimit: level.timeLimit },
  par: level.par,
  effort: level.effort,
  puzzle: decodePuzzle(level),
}));
