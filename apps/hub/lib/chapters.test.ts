// @vitest-environment node
/** The rules every game's chapters follow (docs/DESIGN.md, "Difficulty"). */
import { describe, expect, it } from "vitest";
import { kings } from "@game-center/kings/play";
import { orbit } from "@game-center/orbit/play";
import { shikaku } from "@game-center/shikaku/play";
import { tower } from "@game-center/tower/play";
import { trail } from "@game-center/trail/play";
import { trios as trio } from "@game-center/trio/play";

describe.each([orbit, kings, shikaku, trio, trail, tower])("$name chapters", (game) => {
  const numbers = [...new Set(game.levels.map((level) => level.chapter))];
  const chapters = numbers.map((n) => game.levels.filter((level) => level.chapter === n));

  it("each have a name", () => {
    expect(game.texts.en.chapters).toHaveLength(chapters.length);
  });

  it("vary in length, and no two in a row are as long", () => {
    chapters.forEach((levels, i) => {
      expect(levels.length).toBeGreaterThanOrEqual(10);
      expect(levels.length).toBeLessThanOrEqual(24);
      if (i > 0) expect(levels.length).not.toBe(chapters[i - 1].length);
    });
  });

  it("start easier than the boss before", () => {
    for (let i = 1; i < chapters.length; i++) {
      expect(chapters[i][0].effort).toBeLessThan(chapters[i - 1][chapters[i - 1].length - 1].effort);
    }
  });

  it("end with a boss harder than most of the chapter", () => {
    // Tower's boss is told apart by its guesses (docs/DESIGN.md), but must still not be a light one.
    for (const levels of chapters) {
      const boss = levels[levels.length - 1];
      const lighter = levels.filter((level) => level.effort < boss.effort).length;
      expect(lighter / (levels.length - 1)).toBeGreaterThanOrEqual(0.8);
    }
  });

  it("never hold the same board twice", () => {
    expect(new Set(game.levels.map((level) => JSON.stringify(level.puzzle))).size).toBe(game.levels.length);
  });
});
