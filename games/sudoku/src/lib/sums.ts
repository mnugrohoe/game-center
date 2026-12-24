/** The Killer helper: what the picked cells add up to, so that nobody has to count cage sums in their head. */
import { digitsOf, sumSets, type Cage, type Shape } from "./grid";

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

/** More cells than this say too little to be worth showing. */
const MOST_LEFT = 6;

export interface Leftover {
  /** The cells the rule of 45 speaks about, and what they add up to. */
  cells: number[];
  sum: number;
  /** `out`: the cages reach past whole rows, columns, or boxes. `in`: they do not fill them. */
  side: "out" | "in";
  /** The digit sets that reach the sum, when the cells cannot repeat a digit. */
  sets: number[][];
}

/**
 * Every row, column, and box adds up to the same total. So when the touched cages cover whole ones, what sticks out is
 * their sum minus those totals; and when they lie inside some, the cells left over are the totals minus their sum. The
 * answer with the fewest cells wins.
 */
export function leftoverOf(shape: Shape, touched: readonly Cage[]): Leftover | null {
  const { size, rows, cols, boxes, peers } = shape;
  const caged = new Set(touched.flatMap((cage) => cage.cells));
  if (caged.size === 0) return null;
  const total = touched.reduce((all, cage) => all + cage.sum, 0);
  const each = (size * (size + 1)) / 2;
  const found: Omit<Leftover, "sets">[] = [];
  for (const units of [rows, cols, boxes]) {
    const whole = units.filter((unit) => unit.every((cell) => caged.has(cell)));
    const covered = new Set(whole.flat());
    if (whole.length > 0) {
      found.push({ cells: [...caged].filter((cell) => !covered.has(cell)), sum: total - whole.length * each, side: "out" });
    }
    const around = units.filter((unit) => unit.some((cell) => caged.has(cell)));
    found.push({ cells: around.flat().filter((cell) => !caged.has(cell)), sum: around.length * each - total, side: "in" });
  }
  const [best] = found
    .filter(({ cells }) => cells.length > 0 && cells.length <= MOST_LEFT)
    .sort((a, b) => a.cells.length - b.cells.length);
  if (!best) return null;
  const cells = [...best.cells].sort((a, b) => a - b);
  const apart = cells.every((cell) => cells.every((other) => other === cell || peers[cell].includes(other)));
  return { ...best, cells, sets: apart && cells.length > 1 ? sumSets(size, cells.length, best.sum).map(digitsOf) : [] };
}
