// @vitest-environment node
/** The rules every game's chapters follow (docs/DESIGN.md, "Difficulty"). */
import { describe, expect, it } from "vitest";
import { gradeOf, GRADES } from "@game-center/puzzle-core/game/grade";
import { kings } from "@game-center/kings/play";
import { orbit } from "@game-center/orbit/play";
import { pipes } from "@game-center/pipes/play";
import { shikaku } from "@game-center/shikaku/play";
import { sudoku } from "@game-center/sudoku/play";
import { tower } from "@game-center/tower/play";
import { trail } from "@game-center/trail/play";
import { trios as trio } from "@game-center/trio/play";

describe.each([orbit, kings, shikaku, trio, trail, tower, sudoku, pipes])("$name chapters", (game) => {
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

  // A game that does not have all its chapters yet has not reached its hardest levels.
  it("show every grade once all chapters are there, at least two of them in each chapter, and start a game easy", () => {
    const grade = (level: (typeof game.levels)[number]) => gradeOf(level.effort, game.grades);
    expect(grade(game.levels[0])).toBe("easy");
    if (chapters.length >= 6) expect(new Set(game.levels.map(grade)).size).toBe(GRADES.length);
    for (const levels of chapters) expect(new Set(levels.map(grade)).size).toBeGreaterThanOrEqual(2);
  });

  // Progress is kept by id: a level made again keeps its id, so what a player has opened stays open.
  it("number their ids by position", () => {
    game.levels.forEach((level, i) => expect(level.id.endsWith(`-${String(i + 1).padStart(3, "0")}`), level.id).toBe(true));
  });

  it("never hold the same board twice", () => {
    expect(new Set(game.levels.map((level) => JSON.stringify(level.puzzle))).size).toBe(game.levels.length);
  });
});
