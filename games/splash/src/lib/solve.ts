/** The shortest way to one color, by searching the graph of areas. */
import { areasOf, besides, type Size } from "./splash";

export interface Tap {
  cell: number;
  color: number;
}

/** A set of areas is one number with a bit each. */
export const MAX_AREAS = 30;

/** States looked at before giving up, so that the screen never hangs. */
const BUDGET = 40_000;

/**
 * The fewest taps, or null when there are too many areas or states to be sure. Iterative deepening: a depth is only
 * tried out fully before the next one, so the first answer is a shortest one.
 */
export function solve(size: Size, cells: readonly number[], budget = BUDGET): Tap[] | null {
  const areas = areasOf(size, cells);
  if (areas.length > MAX_AREAS) return null;
  const areaOfCell: number[] = [];
  areas.forEach((area, i) => area.forEach((cell) => (areaOfCell[cell] = i)));
  const near = areas.map((area) => area.reduce((mask, cell) => besides(size, cell).reduce((m, next) => m | (1 << areaOfCell[next]), mask), 0));
  near.forEach((mask, i) => (near[i] = mask & ~(1 << i)));

  const bits = (mask: number) => {
    const found: number[] = [];
    for (let left = mask; left; left &= left - 1) found.push(31 - Math.clz32(left & -left));
    return found;
  };
  const touching = (mask: number) => bits(mask).reduce((all, i) => all | near[i], 0) & ~mask;

  /** The areas of a state: sets of the first areas that share a color and touch. */
  const groupsOf = (colors: number[]) => {
    let seen = 0;
    return colors.flatMap((color, i) => {
      if (seen & (1 << i)) return [];
      let group = 1 << i;
      for (let grown = 0; grown !== group; ) {
        grown = group;
        for (const j of bits(touching(group))) if (colors[j] === color) group |= 1 << j;
      }
      seen |= group;
      return [group];
    });
  };

  /**
   * A tap removes at most one color, and brings two areas at most 2 steps nearer, so both bound the taps left
   * from below.
   */
  const atLeast = (colors: number[], groups: number[]) => {
    let far = 0;
    for (const group of groups) {
      let reached = group;
      for (let step = 1; ; step++) {
        const next = groups.reduce((mask, other) => (other & touching(reached) ? mask | other : mask), reached);
        if (next === reached) break;
        reached = next;
        far = Math.max(far, step);
      }
    }
    return Math.max(new Set(colors).size - 1, Math.ceil(far / 2));
  };

  let looked = 0;
  /** Per state, the most taps it is known not to be enough. */
  const short = new Map<string, number>();
  const path: Tap[] = [];
  const search = (colors: number[], left: number): boolean => {
    const groups = groupsOf(colors);
    if (groups.length === 1) return true;
    const key = colors.join("");
    if (++looked > budget || (short.get(key) ?? -1) >= left || atLeast(colors, groups) > left) return false;
    for (const group of groups) {
      // only the colors beside it: any other one joins nothing
      for (const color of new Set(bits(touching(group)).map((i) => colors[i]))) {
        const next = colors.map((old, i) => (group & (1 << i) ? color : old));
        path.push({ cell: areas[bits(group)[0]][0], color });
        if (search(next, left - 1)) return true;
        path.pop();
      }
    }
    short.set(key, left);
    return false;
  };

  const start = areas.map((area) => cells[area[0]]);
  for (let depth = atLeast(start, groupsOf(start)); looked <= budget; depth++) {
    if (search(start, depth)) return [...path];
  }
  return null;
}
