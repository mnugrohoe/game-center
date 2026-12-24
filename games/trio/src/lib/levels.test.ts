// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import { decodeCard, trioLevels } from "./levels";
import data from "./levels.json";
import { allTrios, mismatchOf, rateTrios, triosLeft } from "./reason";
import { trioRules, type TrioBoard, type TrioMove } from "./rules";
import { findAllTrios } from "./solver";

describe("Trio levels", () => {
  it("never change once released", () => {
    // One hash per chapter. Once a chapter is on master its line never changes.
    const released = [
      "6c8f2dfb8126159a",
      "c1ec760fcecb8a09",
      "e7ea8ea675392844",
      "b3b4d21f7da8f11a",
      "3dbb7953c746aafa",
      "6394e9003941d241",
    ];
    const hashes = released.map((_, i) =>
      createHash("sha256").update(JSON.stringify(data[i])).digest("hex").slice(0, 16),
    );
    expect(hashes).toEqual(released);
    expect(data).toHaveLength(released.length);
  });

  it("have unique ids and cards, at most 12 cards, and every chapter ends with its only boss", () => {
    expect(new Set(trioLevels.map((l) => l.id)).size).toBe(trioLevels.length);
    for (const level of trioLevels) {
      const { cards } = level.puzzle;
      expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
      expect(cards.length).toBeLessThanOrEqual(12);
      expect(allTrios(cards)).toHaveLength(findAllTrios(cards).length);
      const last = trioLevels[level.n]?.chapter !== level.chapter;
      expect(level.kind === "boss").toBe(last);
      expect(level.rules.timeLimit !== undefined).toBe(level.kind === "boss");
    }
  });

  it("chapter 1 brings in one more feature at a time", () => {
    const features = ["symbol", "color", "count", "texture"] as const;
    const first = features.map(
      (feature) => trioLevels.findIndex((l) => new Set(l.puzzle.cards.map((c) => c[feature])).size > 1) + 1,
    );
    expect(first).toEqual([1, 1, 5, 10]);
  });

  it.each(trioLevels.map((level) => [level.id, level] as const))("%s is won by its own hints", (_, level) => {
    const target = level.rules.target!;
    expect(rateTrios(level.puzzle, target)).toMatchObject({ par: level.par, effort: level.effort });
    let session: Session<TrioBoard> = startSession(trioRules, level);
    for (let i = 0; i < target * 2; i++) {
      expect(session.phase).not.toBe("won");
      session = reduce(trioRules, level, session, { type: "tool", tool: "hint", now: i });
    }
    expect(session.phase).toBe("won");
    expect(session.board.found).toHaveLength(target);
    expect(session.mistakes).toBe(0);
  });
});

describe("Trio rules", () => {
  // 0 1 2 is a trio, and so is 0 3 4; no other.
  const puzzle = { cards: ["0020", "0021", "0022", "0120", "0220", "1101"].map(decodeCard) };
  const level = { ...trioLevels[0], puzzle, rules: { target: 2 } };
  const play = (...taps: number[]): Session<TrioBoard> =>
    taps.reduce(
      (s, tap, now) => reduce<typeof puzzle, TrioBoard, TrioMove>(trioRules, level, s, { type: "move", move: { tap }, now }),
      startSession(trioRules, level),
    );

  it("picks a card, puts it back, and submits on the third", () => {
    expect(allTrios(puzzle.cards)).toEqual([[0, 1, 2], [0, 3, 4]]);
    expect(play(0, 1).board.picked).toEqual([0, 1]);
    expect(play(0, 1, 0).board.picked).toEqual([1]);
    expect(play(2, 0, 1).board).toEqual({ picked: [], found: [[0, 1, 2]], wrong: 0, last: { cards: [0, 1, 2], result: "found" } });
  });

  it("keeps the cards: one card can serve in two trios, and the target wins", () => {
    expect(play(0, 1, 2, 0, 3, 4).phase).toBe("won");
  });

  it("counts a wrong try once, also when the player then undoes or takes a hint", () => {
    const wrong = play(0, 1, 5);
    expect(wrong.board.last?.result).toBe("wrong");
    expect(mismatchOf([0, 1, 5].map((place) => puzzle.cards[place]))).toBe("symbol");
    expect(mismatchOf(puzzle.cards.slice(0, 3))).toBeUndefined();
    expect([wrong.mistakes, wrong.phase]).toEqual([1, "playing"]);
    const later = reduce(trioRules, level, wrong, { type: "tool", tool: "hint", now: 9 });
    expect(later.mistakes).toBe(1);
    expect(play(0, 1, 5, 0, 1, 5).mistakes).toBe(2);
  });

  it("does not count a trio twice, and does not call it a mistake", () => {
    const again = play(0, 1, 2, 2, 1, 0);
    expect(again.board.last?.result).toBe("again");
    expect([again.board.found.length, again.mistakes]).toEqual([1, 0]);
  });

  it("hints two cards first, building on what is picked, and the third when asked again", () => {
    const board = play(4).board;
    const hint = trioRules.hint(puzzle, board)!;
    expect(hint).toEqual({ move: { pick: [4, 0] }, reason: "differ1" });
    const next = trioRules.applyMove(puzzle, board, hint.move, {})!.board;
    expect(trioRules.hint(puzzle, next)).toEqual({ move: { pick: [4, 0, 3] }, reason: "third" });
  });

  it("marks the cards that are in no trio left to find, and solves by showing every trio", () => {
    expect(trioRules.wrongPlaces(puzzle, play(0, 1, 2).board)).toEqual(["1", "2", "5"]);
    const done = trioRules.solve(puzzle, play(0, 1).board)!;
    expect(triosLeft(puzzle, done.found)).toEqual([]);
    expect(trioRules.status(puzzle, done, level.rules)).toBe("won");
  });
});
