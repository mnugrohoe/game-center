/** The Killer helper: what the picked cells add up to, so that nobody has to count cage sums in their head. */
import type { Cage } from "./grid";

export interface Sums {
  /** The cages that hold a picked cell. */
  cages: Cage[];
  /** Their sums together, and how many cells they cover. */
  total: number;
  cells: number;
  /** The numbers already in the picked cells, added up, and how many there are. */
  filled: number;
  count: number;
  /** Touched cages that cannot be right any more: full with another sum, or already over. */
  broken: { sum: number; has: number }[];
}

export function sumsOf(cages: readonly Cage[], digits: readonly number[], picked: readonly number[]): Sums {
  const add = (cells: readonly number[]) => cells.reduce((all, cell) => all + digits[cell], 0);
  const touched = cages.filter((cage) => cage.cells.some((cell) => picked.includes(cell)));
  return {
    cages: touched,
    total: touched.reduce((all, cage) => all + cage.sum, 0),
    cells: touched.reduce((all, cage) => all + cage.cells.length, 0),
    filled: add(picked),
    count: picked.filter((cell) => digits[cell]).length,
    broken: touched.flatMap(({ sum, cells }) => {
      const has = add(cells);
      return has > sum || (has !== sum && cells.every((cell) => digits[cell])) ? [{ sum, has }] : [];
    }),
  };
}
