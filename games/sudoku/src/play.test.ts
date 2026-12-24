import { expect, it } from "vitest";
import { TECHNIQUES } from "./lib/techniques";
import { sudoku } from "./play";

it("has a sentence of its own for every technique a hint can name", () => {
  expect(TECHNIQUES.filter(({ id }) => !sudoku.texts.en.reasons[id])).toEqual([]);
});
