/**
 * The drawings of variants: dots, signs, lines, arrows, and clues outside the board. Their rules are in clues.ts.
 * `marksFrom` reads them off a solved board, so every mark is true. Not every possible one is drawn.
 */
import { shuffle } from "@game-center/puzzle-core";
import type { RngFn } from "@game-center/puzzle-core/types";

export type EdgeKind = "white" | "black" | "x" | "v";
export type LineKind = "whisper" | "renban" | "palindrome";

export interface Marks {
  /** Between two cells that share a side. */
  edges?: { a: number; b: number; kind: EdgeKind }[];
  lines?: { kind: LineKind; cells: number[] }[];
  /** The first cell holds the circle. */
  arrows?: number[][];
  parity?: { cell: number; odd: boolean }[];
  /** A number beside a row or a column, outside the board. A little killer clue also points along its diagonal. */
  outside?: { side: "top" | "left" | "right"; at: number; value: number; points?: "down-left" | "down-right" }[];
  /** What the clues without a direction count. */
  outsideKind?: "sandwich" | "skyscraper";
}

export type MarkKind = "kropki" | "xv" | "parity" | "arrow" | LineKind | "sandwich" | "littleKiller" | "skyscraper";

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

export function marksFrom(kind: MarkKind, answer: readonly number[], rng: RngFn): Marks {
  const size = Math.sqrt(answer.length);
  const at = (cell: number) => answer[cell];
  const range = Array.from({ length: size }, (_, i) => i);
  const some = <T>(items: T[], count: number): T[] => shuffle(items, rng).slice(0, count);
  const rows = range.map((r) => range.map((c) => at(r * size + c)));

  if (kind === "kropki" || kind === "xv") {
    const pairs = answer.flatMap((_, a) => around(size, a).filter((b) => b > a).map((b) => [a, b]));
    const edges = pairs.flatMap(([a, b]): NonNullable<Marks["edges"]> => {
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
