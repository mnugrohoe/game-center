// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import { decodeCard, setsLevels } from "./levels";
import data from "./levels.json";
import { allSets, mismatchOf, rateSets, setsLeft } from "./reason";
import { setsRules, type SetsBoard, type SetsMove } from "./rules";
import { findAllSets } from "./solver";

describe("Sets levels", () => {
  it("never change once released", () => {
    // One hash per released chapter. Add a line for a new chapter; never edit an old one.
    const released = ["51a09d70cf5b31bf"];
    const hashes = released.map((_, i) =>
      createHash("sha256").update(JSON.stringify(data[i])).digest("hex").slice(0, 16),
    );
    expect(hashes).toEqual(released);
    expect(data).toHaveLength(released.length);
  });

  it("have unique ids and cards, at most 12 cards, and every chapter ends with its only boss", () => {
    expect(new Set(setsLevels.map((l) => l.id)).size).toBe(setsLevels.length);
    for (const level of setsLevels) {
      const { cards } = level.puzzle;
      expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
      expect(cards.length).toBeLessThanOrEqual(12);
      expect(allSets(cards)).toHaveLength(findAllSets(cards).length);
      const last = setsLevels[level.n]?.chapter !== level.chapter;
      expect(level.kind === "boss").toBe(last);
      expect(level.rules.timeLimit !== undefined).toBe(level.kind === "boss");
    }
  });

  it("chapter 1 brings in one more feature at a time", () => {
    const features = ["symbol", "color", "count", "texture"] as const;
    const first = features.map(
      (feature) => setsLevels.findIndex((l) => new Set(l.puzzle.cards.map((c) => c[feature])).size > 1) + 1,
    );
    expect(first).toEqual([1, 1, 5, 10]);
  });

  it.each(setsLevels.map((level) => [level.id, level] as const))("%s is won by its own hints", (_, level) => {
    const target = level.rules.target!;
    expect(rateSets(level.puzzle, target)).toMatchObject({ par: level.par, effort: level.effort });
    let session: Session<SetsBoard> = startSession(setsRules, level);
    for (let i = 0; i < target * 2; i++) {
      expect(session.phase).not.toBe("won");
      session = reduce(setsRules, level, session, { type: "tool", tool: "hint", now: i });
    }
    expect(session.phase).toBe("won");
    expect(session.board.found).toHaveLength(target);
    expect(session.mistakes).toBe(0);
  });
});

describe("Sets rules", () => {
  // 0 1 2 is a Set, and so is 0 3 4; no other.
  const puzzle = { cards: ["0020", "0021", "0022", "0120", "0220", "1101"].map(decodeCard) };
  const level = { ...setsLevels[0], puzzle, rules: { target: 2 } };
  const play = (...taps: number[]): Session<SetsBoard> =>
    taps.reduce(
      (s, tap, now) => reduce<typeof puzzle, SetsBoard, SetsMove>(setsRules, level, s, { type: "move", move: { tap }, now }),
      startSession(setsRules, level),
    );

  it("picks a card, puts it back, and submits on the third", () => {
    expect(allSets(puzzle.cards)).toEqual([[0, 1, 2], [0, 3, 4]]);
    expect(play(0, 1).board.picked).toEqual([0, 1]);
    expect(play(0, 1, 0).board.picked).toEqual([1]);
    expect(play(2, 0, 1).board).toEqual({ picked: [], found: [[0, 1, 2]], wrong: 0, last: { cards: [0, 1, 2], result: "found" } });
  });

  it("keeps the cards: one card can serve in two Sets, and the target wins", () => {
    expect(play(0, 1, 2, 0, 3, 4).phase).toBe("won");
  });

  it("counts a wrong try once, also when the player then undoes or takes a hint", () => {
    const wrong = play(0, 1, 5);
    expect(wrong.board.last?.result).toBe("wrong");
    expect(mismatchOf([0, 1, 5].map((place) => puzzle.cards[place]))).toBe("symbol");
    expect(mismatchOf(puzzle.cards.slice(0, 3))).toBeUndefined();
    expect([wrong.mistakes, wrong.phase]).toEqual([1, "playing"]);
    const later = reduce(setsRules, level, wrong, { type: "tool", tool: "hint", now: 9 });
    expect(later.mistakes).toBe(1);
    expect(play(0, 1, 5, 0, 1, 5).mistakes).toBe(2);
  });

  it("does not count a Set twice, and does not call it a mistake", () => {
    const again = play(0, 1, 2, 2, 1, 0);
    expect(again.board.last?.result).toBe("again");
    expect([again.board.found.length, again.mistakes]).toEqual([1, 0]);
  });

  it("hints two cards first, building on what is picked, and the third when asked again", () => {
    const board = play(4).board;
    const hint = setsRules.hint(puzzle, board)!;
    expect(hint).toEqual({ move: { pick: [4, 0] }, reason: "differ1" });
    const next = setsRules.applyMove(puzzle, board, hint.move, {})!.board;
    expect(setsRules.hint(puzzle, next)).toEqual({ move: { pick: [4, 0, 3] }, reason: "third" });
  });

  it("marks the cards that are in no Set left to find, and solves by showing every Set", () => {
    expect(setsRules.wrongPlaces(puzzle, play(0, 1, 2).board)).toEqual(["1", "2", "5"]);
    const done = setsRules.solve(puzzle, play(0, 1).board)!;
    expect(setsLeft(puzzle, done.found)).toEqual([]);
    expect(setsRules.status(puzzle, done, level.rules)).toBe("won");
  });
});
