import { describe, expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { effort, make, presets } from "./sandbox";

describe("sandbox", () => {
  it("has presets that make a board", () => {
    for (const { values } of presets) {
      const rng = mkRng(1);
      let made = null;
      for (let i = 0; i < 200 && !made; i++) made = make(values, rng);
      expect(made && effort(made.puzzle, made.rules)).toBeGreaterThan(0);
    }
  });
});
