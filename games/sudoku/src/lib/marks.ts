/**
 * The drawings of variants: dots, signs, lines, arrows, and clues outside the board. Their rules are in clues.ts.
 * `marksFrom` reads them off a solved board, so every mark is true. Not every possible one is drawn.
 */
import { shuffle } from "@game-center/puzzle-core";
import type { RngFn } from "@game-center/puzzle-core/types";

/** `less` says that the digit of `a` is smaller than the digit of `b`. */
export type EdgeKind = "white" | "black" | "x" | "v" | "less";
export type LineKind = "whisper" | "renban" | "palindrome" | "regionSum" | "entropic" | "modular" | "between" | "zipper";

export interface Marks {
  /** Between two cells that share a side. */
  edges?: { a: number; b: number; kind: EdgeKind }[];
  lines?: { kind: LineKind; cells: number[] }[];
  /** The first cell holds the circle. */
  arrows?: number[][];
  parity?: { cell: number; odd: boolean }[];
  /** Two shapes of the same form: the cells in the same place hold the same digit. */
  clones?: [number[], number[]][];
  /** A number beside a row or a column, outside the board. A little killer clue also points along its diagonal. */
  outside?: { side: "top" | "left" | "right"; at: number; value: number; points?: "down-left" | "down-right" }[];
  /** What the clues without a direction count. */
  outsideKind?: "sandwich" | "skyscraper";
}

export type MarkKind = "kropki" | "xv" | "greaterLess" | "parity" | "arrow" | LineKind | "clone" | "sandwich" | "littleKiller" | "skyscraper";

/** Whether anything is drawn: an empty drawing is no puzzle of its variant. */
export const isDrawn = ({ edges, lines, arrows, parity, clones, outside }: Marks): boolean =>
  [edges, lines, arrows, parity, clones, outside].some((list) => list?.length);

/** The cells beside a cell; with \`corners\`, also those that touch it at a corner. */
function around(size: number, cell: number, corners = false): number[] {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if ((!dr && !dc) || (!corners && dr && dc)) continue;
      if (r + dr >= 0 && r + dr < size && c + dc >= 0 && c + dc < size) out.push(cell + dr * size + dc);
    }
  }
  return out;
}

/** Lines that neither share a cell nor cross, of the wanted length, each grown one cell at a time while \`fits\` allows. */
function walks(size: number, rng: RngFn, wanted: number, length: number, fits: (cells: number[]) => boolean, done: (cells: number[]) => boolean): number[][] {
  const taken = new Set<number>();
  const found: number[][] = [];
  /** The diagonal steps of the lines found, by the middle of their 2×2. */
  const middles = new Set<string>();
  const middle = (a: number, b: number) =>
    Math.abs(Math.floor(a / size) - Math.floor(b / size)) === 1 && Math.abs((a % size) - (b % size)) === 1
      ? `${Math.floor(a / size) + Math.floor(b / size)},${(a % size) + (b % size)}`
      : null;
  const crosses = (cells: number[], next: number) => {
    const key = middle(cells[cells.length - 1], next);
    return key !== null && (middles.has(key) || cells.slice(1).some((cell, i) => middle(cells[i], cell) === key));
  };
  const grow = (cells: number[]): number[] | null => {
    if (cells.length === length) return done(cells) ? cells : null;
    for (const next of shuffle(around(size, cells[cells.length - 1], true), rng)) {
      if (taken.has(next) || cells.includes(next) || crosses(cells, next) || !fits([...cells, next])) continue;
      const line = grow([...cells, next]);
      if (line) return line;
    }
    return null;
  };
  for (const start of shuffle(Array.from({ length: size * size }, (_, i) => i), rng)) {
    if (found.length >= wanted) break;
    const line = taken.has(start) ? null : grow([start]);
    if (!line) continue;
    line.forEach((cell) => taken.add(cell));
    line.slice(1).forEach((cell, i) => {
      const key = middle(line[i], cell);
      if (key) middles.add(key);
    });
    found.push(line);
  }
  return found;
}

/**
 * Pairs of equal shapes on other places of the board that hold the same digits, cell by cell. Equal digits never see
 * each other on a solved board, so the two cells of a pair are free to be equal.
 */
function clonesOf(size: number, answer: readonly number[], rng: RngFn): [number[], number[]][] {
  const want = size === 9 ? 4 : size === 6 ? 3 : 2;
  const taken = new Set<number>();
  const found: [number[], number[]][] = [];
  const offsets = Array.from({ length: (2 * size - 1) ** 2 }, (_, i) => [Math.floor(i / (2 * size - 1)) - size + 1, (i % (2 * size - 1)) - size + 1]);
  for (const length of [want, want - 1]) {
    if (length < 2) continue;
    for (let tries = 0; tries < 200 && found.length < 2; tries++) {
      const shape = [Math.floor(rng() * size * size)];
      while (shape.length < length) {
        const next = shape.flatMap((cell) => around(size, cell)).filter((cell) => !shape.includes(cell));
        shape.push(next[Math.floor(rng() * next.length)]);
      }
      if (shape.some((cell) => taken.has(cell))) continue;
      for (const [dr, dc] of shuffle(offsets, rng)) {
        const copy = shape.map((cell) => {
          const r = Math.floor(cell / size) + dr;
          const c = (cell % size) + dc;
          return r >= 0 && r < size && c >= 0 && c < size ? r * size + c : -1;
        });
        if (copy.some((cell, i) => cell < 0 || shape.includes(cell) || taken.has(cell) || answer[cell] !== answer[shape[i]])) continue;
        [...shape, ...copy].forEach((cell) => taken.add(cell));
        found.push([shape, copy]);
        break;
      }
    }
  }
  return found;
}

/** `boxOf` is the box or region of every cell; the region sum lines cross them. */
export function marksFrom(kind: MarkKind, answer: readonly number[], rng: RngFn, boxOf: readonly number[] = []): Marks {
  const size = Math.sqrt(answer.length);
  const at = (cell: number) => answer[cell];
  const range = Array.from({ length: size }, (_, i) => i);
  const some = <T>(items: T[], count: number): T[] => shuffle(items, rng).slice(0, count);
  const rows = range.map((r) => range.map((c) => at(r * size + c)));

  const pairs = () => answer.flatMap((_, a) => around(size, a).filter((b) => b > a).map((b) => [a, b]));
  if (kind === "greaterLess") {
    // A sign says less than a dot, so there are more of them.
    return { edges: some(pairs(), Math.round((size * size) / 3)).map(([a, b]) => (at(a) < at(b) ? { a, b, kind: "less" as const } : { a: b, b: a, kind: "less" as const })) };
  }
  if (kind === "clone") return { clones: clonesOf(size, answer, rng) };
  if (kind === "kropki" || kind === "xv") {
    const edges = pairs().flatMap(([a, b]): NonNullable<Marks["edges"]> => {
      const [low, high] = [at(a), at(b)].sort((x, y) => x - y);
      const found: EdgeKind | null =
        kind === "xv"
          ? low + high === 10 ? "x" : low + high === 5 ? "v" : null
          : high === low * 2 ? "black" : high - low === 1 ? "white" : null;
      return found ? [{ a, b, kind: found }] : [];
    });
    return { edges: some(edges, 14) };
  }
  if (kind === "parity") return { parity: some(range.flatMap((r) => range.map((c) => r * size + c)), 12).map((cell) => ({ cell, odd: at(cell) % 2 === 1 })) };
  if (kind === "arrow") {
    const sum = (cells: number[]) => cells.slice(1).reduce((all, cell) => all + at(cell), 0);
    return { arrows: walks(size, rng, 5, 3, (cells) => sum(cells) <= at(cells[0]), (cells) => sum(cells) === at(cells[0])) };
  }
  if (kind === "whisper" || kind === "renban" || kind === "palindrome") {
    const half = (size + 1) / 2;
    const fits = (cells: number[]) => {
      const digits = cells.map(at);
      if (kind === "whisper") return Math.abs(digits[digits.length - 1] - digits[digits.length - 2]) >= Math.floor(half);
      if (kind === "renban") return new Set(digits).size === digits.length && Math.max(...digits) - Math.min(...digits) < 4;
      return true;
    };
    const done = (cells: number[]) => {
      const digits = cells.map(at);
      if (kind === "renban") return Math.max(...digits) - Math.min(...digits) === cells.length - 1;
      return kind !== "palindrome" || digits.every((digit, i) => digit === digits[digits.length - 1 - i]);
    };
    return { lines: walks(size, rng, 4, 4, fits, done).map((cells) => ({ kind, cells })) };
  }
  const drawn = (length: number, fits: (digits: number[], cells: number[]) => boolean, done: (digits: number[], cells: number[]) => boolean): Marks => ({
    lines: walks(size, rng, 4, length, (cells) => fits(cells.map(at), cells), (cells) => done(cells.map(at), cells)).map((cells) => ({ kind: kind as LineKind, cells })),
  });
  if (kind === "entropic" || kind === "modular") {
    const group = (digit: number) => (kind === "modular" ? digit % 3 : Math.floor(((digit - 1) * 3) / size));
    const fits = (digits: number[]) => {
      const last = digits.slice(-3).map(group);
      return new Set(last).size === last.length;
    };
    return drawn(5, fits, () => true);
  }
  if (kind === "between") {
    const inside = (digits: number[]) => {
      const [low, high] = [digits[0], digits[digits.length - 1]].sort((x, y) => x - y);
      return digits.slice(1, -1).every((digit) => digit > low && digit < high);
    };
    // Every digit after the first end lies on one side of it.
    const fits = (digits: number[]) => digits.length >= 5 || new Set(digits.slice(1).map((digit) => Math.sign(digit - digits[0]))).size === 1 && digits[1] !== digits[0];
    return drawn(5, fits, inside);
  }
  if (kind === "zipper") {
    const sums = (digits: number[]) => (digits.length < 4 ? true : digits[1] + digits[3] === digits[2]) && (digits.length < 5 || digits[0] + digits[4] === digits[2]);
    return drawn(5, (digits) => sums(digits) && (digits.length !== 3 || (digits[0] < digits[2] && digits[1] < digits[2])), sums);
  }
  if (kind === "regionSum") {
    /** The sum of each run of the line inside one box. */
    const pieces = (digits: number[], cells: number[]) =>
      digits.reduce<number[]>((all, digit, i) => {
        if (i === 0 || boxOf[cells[i]] !== boxOf[cells[i - 1]]) all.push(0);
        all[all.length - 1] += digit;
        return all;
      }, []);
    const fits = (digits: number[], cells: number[]) => {
      const [first, ...rest] = pieces(digits, cells);
      return rest.every((sum, i) => (i < rest.length - 1 ? sum === first : sum <= first));
    };
    return drawn(4, fits, (digits, cells) => {
      const all = pieces(digits, cells);
      return all.length > 1 && all.every((sum) => sum === all[0]);
    });
  }
  const lineNumbers = range.flatMap((i) => [
    { side: "left" as const, at: i, line: rows[i] },
    { side: "top" as const, at: i, line: range.map((r) => rows[r][i]) },
  ]);
  if (kind === "sandwich") {
    return {
      outsideKind: kind,
      outside: lineNumbers.map(({ side, at: index, line }) => {
        const [from, to] = [line.indexOf(1), line.indexOf(size)].sort((x, y) => x - y);
        return { side, at: index, value: line.slice(from + 1, to).reduce((a, b) => a + b, 0) };
      }),
    };
  }
  if (kind === "skyscraper") {
    const seen = (line: number[]) => line.filter((height, i) => line.slice(0, i).every((other) => other < height)).length;
    return { outsideKind: kind, outside: lineNumbers.map(({ side, at: index, line }) => ({ side, at: index, value: seen(line) })) };
  }
  // Little killer: from the top edge down a diagonal, to the right or to the left.
  const clues = some(range.slice(1, size - 1), 4).map((start, i) => {
    const step = i % 2 ? -1 : 1;
    let value = 0;
    for (let r = 0, c = start; c >= 0 && c < size; r++, c += step) value += rows[r][c];
    return { side: "top" as const, at: start, value, points: step > 0 ? ("down-right" as const) : ("down-left" as const) };
  });
  return { outside: clues };
}
