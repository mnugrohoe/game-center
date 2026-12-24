// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import { shikakuLevels } from "./levels";
import data from "./levels.json";
import { boxKey, findSolutions, overlaps, rateShikaku, type Box, type ShikakuLevelPuzzle } from "./reason";
import { shikakuRules } from "./rules";
import { makePuzzle, maxArea } from "./tiles";
import { checkShikakuAnchor, checkShikakuComplete } from "./validation";

/** The checks of the old game, written apart from the new rules. */
const isRight = ({ width, height, clues }: ShikakuLevelPuzzle, board: Box[]): boolean => {
  const old = { width, height, infos: clues.map(({ x, y, area }, id) => ({ id, area, anchor: { x, y } })) };
  const rects = board.map((box, id) => ({ id, ...box }));
  const marked = rects.map((rect) => ({ ...rect, validAnchor: checkShikakuAnchor(rect, old as never) }));
  return (
    checkShikakuComplete(marked, old as never) &&
    board.every((a, i) => board.slice(i + 1).every((b) => !overlaps(a, b)))
  );
};

describe("Shikaku levels", () => {
  it("never change once released", () => {
    // One hash per released chapter. Add a line for a new chapter; never edit an old one.
    const released = ["fc479c43c8e9efd0"];
    const hashes = released.map((_, i) =>
      createHash("sha256").update(JSON.stringify(data[i])).digest("hex").slice(0, 16),
    );
    expect(hashes).toEqual(released);
    expect(data).toHaveLength(released.length);
  });

  it("have unique ids, and every chapter of any length ends with its only boss", () => {
    expect(new Set(shikakuLevels.map((l) => l.id)).size).toBe(shikakuLevels.length);
    for (const level of shikakuLevels) {
      const last = shikakuLevels[level.n]?.chapter !== level.chapter;
      expect(level.kind === "boss").toBe(last);
      expect(level.rules.timeLimit !== undefined).toBe(level.kind === "boss");
    }
  });

  it("stay within 10×12, with numbers of 2 or more that fill the board", () => {
    for (const { puzzle } of shikakuLevels) {
      expect(puzzle.width).toBeLessThanOrEqual(10);
      expect(puzzle.height).toBeLessThanOrEqual(12);
      expect(Math.min(...puzzle.clues.map((c) => c.area))).toBeGreaterThanOrEqual(2);
      expect(puzzle.clues.reduce((sum, c) => sum + c.area, 0)).toBe(puzzle.width * puzzle.height);
    }
  });

  it("chapter 1 teaches one way of thinking after the other", () => {
    const steps = shikakuLevels.filter((l) => l.chapter === 1).map((l) => rateShikaku(l.puzzle)!.steps);
    const first = (reason: keyof (typeof steps)[number]) => steps.findIndex((s) => s[reason] > 0) + 1;
    expect([first("single"), first("reach"), first("shared"), first("noRoom"), first("whatIf")]).toEqual([1, 5, 13, 17, 0]);
  });

  it.each(shikakuLevels.map((level) => [level.id, level] as const))("%s has one solution and is won by its own hints in time", (_, level) => {
    const { puzzle, par, effort } = level;
    expect(rateShikaku(puzzle)).toMatchObject({ par, effort });
    expect(findSolutions(puzzle, [], 2)).toHaveLength(1);

    const count = puzzle.clues.length;
    let session: Session<Box[]> = startSession(shikakuRules, level);
    for (let i = 0; i < count; i++) {
      const { move } = shikakuRules.hint(puzzle, session.board)!;
      session = reduce(shikakuRules, level, session, { type: "move", move, now: (i * par * 1000) / count });
    }
    expect([session.phase, session.mistakes]).toEqual(["won", 0]);
    expect(isRight(puzzle, session.board)).toBe(true);
  });
});

describe("Shikaku rules", () => {
  const level = shikakuLevels[9];
  const { puzzle } = level;
  const solution = shikakuRules.solve(puzzle, [])!;
  const [first, second] = solution;
  const move = (board: Box[], box: Box, remove?: boolean) => shikakuRules.applyMove(puzzle, board, { box, remove }, {});
  const wrongBox: Box = { x: 0, y: 0, w: puzzle.width, h: 1 };

  it("draws over what a rectangle covers, takes rectangles away, and refuses what changes nothing", () => {
    expect(move([first, second], wrongBox)!.board).toEqual(
      [...[first, second].filter((box) => !overlaps(box, wrongBox)), wrongBox],
    );
    expect(move([first, second], { x: first.x, y: first.y, w: 1, h: 1 }, true)!.board).toEqual([second]);
    expect(move([first], first)).toBeNull();
    expect(move([], { x: 0, y: 0, w: 1, h: 1 })).toBeNull();
    expect(move([], { x: -1, y: 0, w: 2, h: 1 })).toBeNull();
    expect(move([], { x: 0, y: 0, w: puzzle.width + 1, h: 1 })).toBeNull();
  });

  it("does not win with a rectangle missing, twice, or over another", () => {
    expect(shikakuRules.status(puzzle, solution, {})).toBe("won");
    expect(shikakuRules.status(puzzle, solution.slice(1), {})).toBe("playing");
    expect(shikakuRules.status(puzzle, [...solution.slice(1), second], {})).toBe("playing");
  });

  it("finds wrong rectangles, and the hint takes them away", () => {
    expect(shikakuRules.violations(puzzle, [first, wrongBox])).toBe(1);
    expect(shikakuRules.wrongPlaces(puzzle, [wrongBox])).toEqual([boxKey(wrongBox)]);
    expect(shikakuRules.hint(puzzle, [wrongBox])).toEqual({ move: { box: wrongBox, remove: true }, reason: "fix" });
    expect(shikakuRules.wrongPlaces(puzzle, [first, second])).toEqual([]);
  });

  it("accepts every solution of a board that has more than one", () => {
    const loose = { width: 2, height: 2, clues: [{ x: 0, y: 0, area: 2 }, { x: 1, y: 1, area: 2 }] };
    const all = findSolutions(loose, [], 9);
    expect(all).toHaveLength(2);
    expect(rateShikaku(loose)).toBeNull();
    for (const board of all) {
      expect(shikakuRules.status(loose, board, {})).toBe("won");
      expect(shikakuRules.wrongPlaces(loose, board)).toEqual([]);
    }
    expect(shikakuRules.hint(loose, [])!.reason).toBe("free");
  });
});

it("makes full boards with one solution", () => {
  const rng = mkRng(7);
  for (const [width, height] of [[5, 5], [8, 8], [10, 12]]) {
    let made: ReturnType<typeof makePuzzle> = null;
    for (let i = 0; i < 50 && !made; i++) made = makePuzzle(width, height, rng);
    const { puzzle, boxes } = made!;
    expect(isRight(puzzle, boxes)).toBe(true);
    expect(Math.max(...puzzle.clues.map((c) => c.area))).toBeLessThanOrEqual(maxArea(width, height));
    expect(findSolutions(puzzle, [], 2)).toHaveLength(1);
  }
});
