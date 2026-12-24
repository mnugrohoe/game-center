// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import { towerLevels } from "./levels";
import data from "./levels.json";
import { answersLeft, rateTower } from "./reason";
import { guessesOf, towerRules, type TowerBoard, type TowerMove } from "./rules";

describe("Tower levels", () => {
  it("never change once released", () => {
    // One hash per chapter. Once a chapter is on master its line never changes.
    const released = [
      "bfa3eff038927a1f",
      "c666401722a3b780",
      "4f766accefa6242d",
      "97a45dfc1327c8b1",
      "0923e1d5d257574a",
      "b4a878da5a9db735",
    ];
    const hashes = released.map((_, i) =>
      createHash("sha256").update(JSON.stringify(data[i])).digest("hex").slice(0, 16),
    );
    expect(hashes).toEqual(released);
    expect(data).toHaveLength(released.length);
  });

  it("never look the same at the start as another level", () => {
    const startOf = ({ puzzle: { slots, colors, repeats, given }, rules }: (typeof towerLevels)[number]) =>
      JSON.stringify([slots, colors, repeats, rules.attempts, given]);
    const later = towerLevels.filter((l) => l.chapter > 1);
    // Chapter 1 was released with one such pair; later levels may match neither it nor each other.
    const first = new Set(towerLevels.filter((l) => l.chapter === 1).map(startOf));
    expect(new Set(later.map(startOf)).size).toBe(later.length);
    expect(later.filter((l) => first.has(startOf(l)))).toEqual([]);
  });

  it("have unique ids, and every chapter ends with its only boss, which has the fewest attempts for its size", () => {
    expect(new Set(towerLevels.map((l) => l.id)).size).toBe(towerLevels.length);
    for (const level of towerLevels) {
      const last = towerLevels[level.n]?.chapter !== level.chapter;
      expect(level.kind === "boss").toBe(last);
      if (!last) continue;
      const others = towerLevels.filter((l) => l.chapter === level.chapter && l !== level && l.puzzle.slots >= level.puzzle.slots);
      expect(others.every((l) => l.rules.attempts! > level.rules.attempts!)).toBe(true);
    }
  });

  it.each(towerLevels.map((level) => [level.id, level] as const))("%s can be won by thinking, and by its own hints", (_, level) => {
    const { puzzle, rules } = level;
    const rating = rateTower(puzzle, rules.attempts!);
    expect(rating).toMatchObject({ par: level.par, effort: level.effort, expected: puzzle.expected });
    expect(rating.wins).toBeGreaterThanOrEqual(0.95);
    expect(new Set(puzzle.answer).size < puzzle.slots && !puzzle.repeats).toBe(false);

    let session: Session<TowerBoard> = startSession(towerRules, level, level.n);
    for (let i = 0; i <= puzzle.slots; i++) session = reduce(towerRules, level, session, { type: "tool", tool: "hint", now: i });
    expect([session.phase, session.mistakes, guessesOf(puzzle, session.board)]).toEqual(["won", 0, 1]);
  });
});

describe("Tower rules", () => {
  const level = {
    ...towerLevels[0],
    rules: { attempts: 3 },
    puzzle: { slots: 3, colors: 4, repeats: false, answer: [0, 1, 2], given: [[1, 0, 3]], expected: 1 },
  };
  const { puzzle } = level;
  const start = (): Session<TowerBoard> => {
    const session = startSession(towerRules, level, 5);
    return { ...session, board: { ...session.board, answer: puzzle.answer, rows: puzzle.given } };
  };
  const guess = (session: Session<TowerBoard>, row: number[]) =>
    [...row.map((color, slot): TowerMove => ({ slot, color })), { submit: true } as const].reduce(
      (s, move) => reduce<typeof puzzle, TowerBoard, TowerMove>(towerRules, level, s, { type: "move", move, now: 1 }),
      session,
    );

  it("mixes the colors with every try, and keeps the puzzle as hard as it was", () => {
    const big = towerLevels[13];
    const boards = [1, 2, 3, 4, 5].map((seed) => towerRules.createBoard(big.puzzle, big.rules, seed));
    expect(new Set(boards.map(({ answer }) => answer.join(""))).size).toBeGreaterThan(1);
    const left = boards.map(({ rows, answer }) => answersLeft(big.puzzle, rows, answer).length);
    expect(new Set(left)).toEqual(new Set([answersLeft(big.puzzle, big.puzzle.given, big.puzzle.answer).length]));
    const first = startSession(towerRules, big, 1);
    const again = [2, 3, 4, 5].map((now) => reduce(towerRules, big, first, { type: "restart", now }).board.answer.join(""));
    expect(new Set(again).size).toBeGreaterThan(1);
  });

  it("does not submit an unfinished row or a guess that is on the board already", () => {
    expect(towerRules.applyMove(puzzle, start().board, { submit: true }, {})).toBeNull();
    const board = { ...start().board, current: [1, 0, 3] };
    expect(towerRules.applyMove(puzzle, board, { submit: true }, {})).toBeNull();
  });

  it("counts every guess after the expected number as a mistake, and loses when the attempts run out", () => {
    let s = guess(start(), [3, 2, 1]);
    expect([s.phase, s.mistakes]).toEqual(["playing", 0]);
    s = guess(s, [2, 3, 0]);
    expect([s.phase, s.mistakes]).toEqual(["playing", 1]);
    expect(guess(s, [0, 1, 2])).toMatchObject({ phase: "won", mistakes: 2 });
    expect(guess(s, [0, 2, 1])).toMatchObject({ phase: "lost", lostBy: "rules" });
  });

  it("checks the current row against the clues, also when it is not full yet", () => {
    const board = start().board;
    expect(towerRules.wrongPlaces(puzzle, board)).toEqual([]);
    expect(towerRules.wrongPlaces(puzzle, { ...board, current: [0, 1, 2] })).toEqual([]);
    // The clue says that no color of the first guess is in its place.
    expect(towerRules.wrongPlaces(puzzle, { ...board, current: [1, null, null] })).toEqual(["row-0"]);
  });

  it("keeps a revealed slot for the next guess", () => {
    let s = reduce(towerRules, level, start(), { type: "tool", tool: "hint", now: 1 });
    expect(s.board.current).toEqual([0, null, null]);
    s = guess(s, [0, 2, 1]);
    expect(s.board.current).toEqual([0, null, null]);
  });

  it("does not go on after the player has seen the answer, also when it was saved", () => {
    const lost = [[3, 2, 1], [2, 3, 0], [0, 2, 1]].reduce(guess, start());
    const seen = JSON.parse(JSON.stringify(reduce(towerRules, level, lost, { type: "showAnswer", now: 2 })));
    expect(reduce(towerRules, level, seen, { type: "tool", tool: "time", now: 3 })).toBe(seen);
    expect(reduce(towerRules, level, start(), { type: "showAnswer", now: 1 }).answerSeen).toBeUndefined();
  });

  it("copies an earlier guess, but not over a revealed slot", () => {
    const board = { ...start().board, known: [0, null, null], current: [0, null, null] };
    expect(towerRules.applyMove(puzzle, board, { row: [1, 0, 3] }, {})!.board.current).toEqual([0, 0, 3]);
  });

  it("loses, and goes on with one more guess", () => {
    const lost = [[3, 2, 1], [2, 3, 0], [0, 2, 1]].reduce(guess, start());
    const more = reduce(towerRules, level, lost, { type: "tool", tool: "time", now: 2 });
    expect(more.phase).toBe("playing");
    expect(guess(more, [0, 1, 2]).phase).toBe("won");
    const again = guess(more, [1, 2, 0]);
    expect(again.phase).toBe("lost");
    expect(reduce(towerRules, level, again, { type: "tool", tool: "time", now: 3 })).toBe(again);
  });

  it("solves by adding the answer as the last guess", () => {
    const done = towerRules.solve(puzzle, start().board)!;
    expect(towerRules.status(puzzle, done, level.rules)).toBe("won");
  });
});
