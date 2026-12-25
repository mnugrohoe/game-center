// @vitest-environment node
import { describe, expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { support } from "./clues";
import { findAnswers } from "./generator";
import { shapeOf } from "./grid";
import { marksFrom, type MarkKind } from "./marks";

const KINDS: MarkKind[] = [
  "kropki", "xv", "greaterLess", "parity", "arrow", "whisper", "renban", "palindrome", "clone",
  "between", "zipper", "regionSum", "entropic", "modular", "sandwich", "littleKiller", "skyscraper",
];

describe("Sudoku variant drawings", () => {
  const answer = findAnswers({ size: 9 }, Array(81).fill(0), 1)[0];
  const at = (cell: number) => answer[cell];

  it.each(KINDS)("%s: finds something to draw on a solved board", (kind) => {
    const marks = marksFrom(kind, answer, mkRng(1), shapeOf(9).boxOf);
    expect(Object.values(marks).flat().length).toBeGreaterThan(0);
  });

  it("draws only what is true", () => {
    const rng = mkRng(3);
    for (const { a, b, kind } of marksFrom("kropki", answer, rng).edges!) {
      const [low, high] = [at(a), at(b)].sort();
      expect(kind === "black" ? high === low * 2 : high - low === 1).toBe(true);
    }
    for (const { a, b, kind } of marksFrom("xv", answer, rng).edges!) expect(at(a) + at(b)).toBe(kind === "x" ? 10 : 5);
    for (const { cell, odd } of marksFrom("parity", answer, rng).parity!) expect(at(cell) % 2 === 1).toBe(odd);
    for (const [circle, ...body] of marksFrom("arrow", answer, rng).arrows!) expect(body.reduce((all, cell) => all + at(cell), 0)).toBe(at(circle));
    for (const { cells } of marksFrom("whisper", answer, rng).lines!) {
      cells.slice(1).forEach((cell, i) => expect(Math.abs(at(cell) - at(cells[i]))).toBeGreaterThanOrEqual(5));
    }
    for (const { cells } of marksFrom("renban", answer, rng).lines!) {
      const digits = cells.map(at).sort();
      expect(digits.every((digit, i) => digit === digits[0] + i)).toBe(true);
    }
    for (const { cells } of marksFrom("palindrome", answer, rng).lines!) expect(cells.map(at)).toEqual(cells.map(at).reverse());
    for (const { a, b } of marksFrom("greaterLess", answer, rng).edges!) expect(at(a)).toBeLessThan(at(b));
    for (const [one, two] of marksFrom("clone", answer, rng).clones!) expect(two.map(at)).toEqual(one.map(at));
    // Every line kind also keeps its own rule on the solved board.
    for (const kind of ["between", "zipper", "regionSum", "entropic", "modular"] as const) {
      const marks = marksFrom(kind, answer, rng, shapeOf(9).boxOf);
      for (const clue of shapeOf({ size: 9, marks }).clues) {
        expect(support(clue, clue.cells.map((cell) => 1 << (at(cell) - 1))).every(Boolean)).toBe(true);
      }
    }
  });
});
