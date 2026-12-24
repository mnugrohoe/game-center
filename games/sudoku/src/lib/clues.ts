/**
 * The rules of the drawn variants. Every one is a small machine that reads the digits of its cells in order, so that one
 * definition serves the hints, the solver, the generator, and the red cells.
 */
import { bit, digitsOf } from "./bits";
import type { Marks } from "./marks";

export interface Clue {
  /** The technique that reads it. */
  id: string;
  cells: number[];
  start: number;
  /** The state after a digit at place \`i\`, or null when the rule is already broken. */
  step: (state: number, digit: number, i: number) => number | null;
  accept: (state: number) => boolean;
  /** A whole row or column, which holds every digit once. */
  distinct?: boolean;
}

/** A rule between each digit and the one before it. */
const between = (id: string, cells: number[], fits: (a: number, b: number) => boolean): Clue => ({
  id,
  cells,
  start: 0,
  step: (before, digit) => (!before || fits(before, digit) ? digit : null),
  accept: () => true,
});

export function cluesOf(size: number, marks: Marks = {}): Clue[] {
  const range = Array.from({ length: size }, (_, i) => i);
  const row = (r: number) => range.map((c) => r * size + c);
  const column = (c: number) => range.map((r) => r * size + c);
  const edges = (marks.edges ?? []).map(({ a, b, kind }) =>
    kind === "white"
      ? between("dot", [a, b], (x, y) => Math.abs(x - y) === 1)
      : kind === "black"
        ? between("dot", [a, b], (x, y) => x === 2 * y || y === 2 * x)
        : between("sign", [a, b], (x, y) => x + y === (kind === "x" ? 10 : 5)),
  );
  const parity = (marks.parity ?? []).map(
    ({ cell, odd }): Clue => ({ id: "parity", cells: [cell], start: 0, step: (_, digit) => (digit % 2 === (odd ? 1 : 0) ? 0 : null), accept: () => true }),
  );
  const lines = (marks.lines ?? []).map(({ kind, cells }): Clue => {
    if (kind === "whisper") return between("whisper", cells, (x, y) => Math.abs(x - y) >= Math.floor((size + 1) / 2));
    if (kind === "renban") {
      return {
        id: "renban",
        cells,
        // The digits used, as a mask: none twice, and in the end side by side.
        start: 0,
        step: (used, digit) => {
          if (used & bit(digit)) return null;
          const all = digitsOf(used | bit(digit));
          return all[all.length - 1] - all[0] < cells.length ? used | bit(digit) : null;
        },
        accept: () => true,
      };
    }
    // A palindrome keeps the digits of its first half, in base 16, and takes them off again from the middle on.
    const half = Math.floor(cells.length / 2);
    const middle = cells.length % 2;
    return {
      id: "palindrome",
      cells,
      start: 0,
      step: (seen, digit, i) => {
        if (i < half) return seen * 16 + digit;
        if (middle && i === half) return seen;
        return seen % 16 === digit ? Math.floor(seen / 16) : null;
      },
      accept: () => true,
    };
  });
  const arrows = (marks.arrows ?? []).map(
    (cells): Clue => ({
      id: "arrow",
      cells,
      start: 0,
      // What the circle still has to be filled with.
      step: (left, digit, i) => (i === 0 ? digit : left >= digit ? left - digit : null),
      accept: (left) => left === 0,
    }),
  );
  const outside = (marks.outside ?? []).map(({ side, at, value, points }): Clue => {
    if (points) {
      const cells: number[] = [];
      for (let r = 0, c = at; c >= 0 && c < size; r++, c += points === "down-right" ? 1 : -1) cells.push(r * size + c);
      return { id: "littleKiller", cells, start: 0, step: (sum, digit) => (sum + digit <= value ? sum + digit : null), accept: (sum) => sum === value };
    }
    const cells = side === "top" ? column(at) : row(at);
    if (marks.outsideKind === "skyscraper") {
      // The highest so far and how many were seen.
      return {
        id: "skyscraper",
        cells: side === "right" ? [...cells].reverse() : cells,
        distinct: true,
        start: 0,
        step: (state, height) => {
          const [highest, seen] = [Math.floor(state / 100), state % 100];
          if (height < highest) return state;
          return seen < value ? height * 100 + seen + 1 : null;
        },
        accept: (state) => state % 100 === value,
      };
    }
    // Sandwich: how many of the two breads were passed, and the sum between them.
    return {
      id: "sandwich",
      cells,
      distinct: true,
      start: 0,
      step: (state, digit) => {
        const [bread, sum] = [Math.floor(state / 100), state % 100];
        if (digit === 1 || digit === size) return bread === 1 && sum !== value ? null : (bread + 1) * 100 + sum;
        if (bread !== 1) return state;
        return sum + digit <= value ? state + digit : null;
      },
      accept: (state) => state === 200 + value,
    };
  });
  return [...edges, ...parity, ...lines, ...arrows, ...outside];
}

/**
 * For every cell of a clue, the digits that take part in at least one way of keeping it, given the digits each cell may
 * still hold. All zero when there is no way.
 */
export function support(clue: Clue, masks: readonly number[]): number[] {
  const found = clue.cells.map(() => 0);
  const known = new Map<string, boolean>();
  const walk = (i: number, state: number, used: number): boolean => {
    if (i === clue.cells.length) return clue.accept(state);
    const key = `${i} ${state} ${used}`;
    const before = known.get(key);
    if (before !== undefined) return before;
    let any = false;
    for (const digit of digitsOf(masks[i] & ~used)) {
      const next = clue.step(state, digit, i);
      if (next !== null && walk(i + 1, next, clue.distinct ? used | bit(digit) : 0)) {
        found[i] |= bit(digit);
        any = true;
      }
    }
    known.set(key, any);
    return any;
  };
  walk(0, clue.start, 0);
  return found;
}
