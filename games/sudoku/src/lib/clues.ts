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

/** Non-consecutive: a rule on every two cells that share a side. */
export const neighbourClues = (size: number): Clue[] =>
  Array.from({ length: size * size }, (_, a) => a).flatMap((a) =>
    [...(a % size < size - 1 ? [a + 1] : []), ...(a + size < size * size ? [a + size] : [])].map((b) =>
      between("nonConsecutive", [a, b], (x, y) => Math.abs(x - y) !== 1),
    ),
  );

/** `boxOf` is the box or region of every cell; only the region sum lines read it. */
export function cluesOf(size: number, marks: Marks = {}, boxOf: readonly number[] = []): Clue[] {
  const range = Array.from({ length: size }, (_, i) => i);
  const row = (r: number) => range.map((c) => r * size + c);
  const column = (c: number) => range.map((r) => r * size + c);
  const edges = (marks.edges ?? []).map(({ a, b, kind }) =>
    kind === "white"
      ? between("dot", [a, b], (x, y) => Math.abs(x - y) === 1)
      : kind === "black"
        ? between("dot", [a, b], (x, y) => x === 2 * y || y === 2 * x)
        : kind === "less"
          ? between("compare", [a, b], (x, y) => x < y)
          : between("sign", [a, b], (x, y) => x + y === (kind === "x" ? 10 : 5)),
  );
  const parity = (marks.parity ?? []).map(
    ({ cell, odd }): Clue => ({ id: "parity", cells: [cell], start: 0, step: (_, digit) => (digit % 2 === (odd ? 1 : 0) ? 0 : null), accept: () => true }),
  );
  const clones = (marks.clones ?? []).flatMap(([one, two]) => one.map((cell, i) => between("clone", [cell, two[i]], (x, y) => x === y)));
  const lines = (marks.lines ?? []).map(({ kind, cells }): Clue => {
    if (kind === "regionSum") {
      return {
        id: "regionSum",
        cells,
        // The sum every piece must have (0 while the first piece runs) times 1000, plus the sum of this piece.
        start: 0,
        step: (state, digit, i) => {
          let [target, sum] = [Math.floor(state / 1000), state % 1000];
          if (i > 0 && boxOf[cells[i]] !== boxOf[cells[i - 1]]) {
            if (target && sum !== target) return null;
            [target, sum] = [target || sum, 0];
          }
          sum += digit;
          return target && sum > target ? null : target * 1000 + sum;
        },
        accept: (state) => Math.floor(state / 1000) === state % 1000,
      };
    }
    if (kind === "entropic" || kind === "modular") {
      // Low, middle, and high digits, or what is left over after dividing by three.
      const group = (digit: number) => 1 + (kind === "modular" ? digit % 3 : Math.floor(((digit - 1) * 3) / size));
      return {
        id: kind,
        cells,
        // The groups of the two cells before, in base 4.
        start: 0,
        step: (before, digit) => {
          const next = group(digit);
          return next === before % 4 || next === Math.floor(before / 4) ? null : (before % 4) * 4 + next;
        },
        accept: () => true,
      };
    }
    if (kind === "between") {
      return {
        id: "between",
        // Both ends first, so that every other digit can be held against them.
        cells: [cells[0], cells[cells.length - 1], ...cells.slice(1, -1)],
        start: 0,
        step: (state, digit, i) => {
          if (i === 0) return digit;
          if (i === 1) return Math.abs(digit - state) < 2 ? null : Math.min(state, digit) * 10 + Math.max(state, digit);
          return digit > Math.floor(state / 10) && digit < state % 10 ? state : null;
        },
        accept: () => true,
      };
    }
    if (kind === "zipper") {
      const middle = Math.floor(cells.length / 2);
      return {
        id: "zipper",
        // The middle first, then the pairs from the inside out.
        cells: [cells[middle], ...Array.from({ length: middle }, (_, i) => [cells[middle - 1 - i], cells[middle + 1 + i]]).flat()],
        // The digit of the middle times 100, plus the first digit of the pair being read.
        start: 0,
        step: (state, digit, i) => {
          const [target, first] = [Math.floor(state / 100), state % 100];
          if (i === 0) return digit * 100;
          if (i % 2 === 1) return digit < target ? state + digit : null;
          return first + digit === target ? target * 100 : null;
        },
        accept: () => true,
      };
    }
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
  return [...edges, ...parity, ...clones, ...lines, ...arrows, ...outside];
}

/**
 * For every cell of a clue, the digits that take part in at least one way of keeping it, given the digits each cell may
 * still hold. All zero when there is no way.
 */
export function support(clue: Clue, masks: readonly number[]): number[] {
  const found = clue.cells.map(() => 0);
  // Two cells need no memory of the ways tried; a board full of such rules is read very often.
  if (clue.cells.length === 2) {
    for (const first of digitsOf(masks[0])) {
      const state = clue.step(clue.start, first, 0);
      if (state === null) continue;
      for (const second of digitsOf(clue.distinct ? masks[1] & ~bit(first) : masks[1])) {
        const end = clue.step(state, second, 1);
        if (end === null || !clue.accept(end)) continue;
        found[0] |= bit(first);
        found[1] |= bit(second);
      }
    }
    return found;
  }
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
