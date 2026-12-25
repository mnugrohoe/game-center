import { describe, expect, it } from "vitest";
import { pipesLevels } from "./levels";
import { complete } from "./pipes";
import { ratePipes, solveByThinking } from "./reason";

describe("levels", () => {
  it("can all be finished by thinking, with the effort and time they store", () => {
    for (const { id, puzzle, effort, par } of pipesLevels) {
      expect(complete(puzzle, puzzle.pieces), id).toBe(false);
      expect(complete(puzzle, solveByThinking(puzzle).masks), id).toBe(true);
      expect(ratePipes(puzzle), id).toMatchObject({ effort, par });
    }
  });

  it("fit a phone: at most 7 across", () => {
    for (const { puzzle } of pipesLevels) expect(puzzle.width).toBeLessThanOrEqual(7);
  });
});
