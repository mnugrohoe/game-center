// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { getRegionCells, isConnected, mkRng } from "@game-center/puzzle-core";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import { kingsLevels } from "./levels";
import data from "./levels.json";
import { emptyMarks, findSolutions, kingsOn, place, rateKings, type Cell, type KingsLevelPuzzle, type Marks } from "./reason";
import { makeRegions } from "./regions";
import { conflictsOf, kingsRules } from "./rules";
import { checkKingsComplete } from "./validation";

const isWhole = ({ size, regions }: KingsLevelPuzzle): boolean =>
  regions.every((_, id) => {
    const cells = getRegionCells(regions, id);
    return cells.length > 0 && isConnected(cells, regions);
  }) && regions.flat().every((id) => id >= 0 && id < size);

/** The check of the old game, written apart from the new rules. */
const isRight = ({ size, regions }: KingsLevelPuzzle, marks: Marks): boolean =>
  checkKingsComplete(
    marks.map((row) => row.map((mark) => (mark === 2 ? 3 : 0))),
    { size, grid: regions, params: { N: size } } as Parameters<typeof checkKingsComplete>[1],
  );

describe("Kings levels", () => {
  it("never change once released", () => {
    // One hash per chapter. Once a chapter is on master its line never changes.
    const released = [
      "ec7d9bfdb4f96375",
      "0b00da226384d92e",
      "370267b31375175f",
      "5cb839126b1f6584",
      "be8a6d865c363f3b",
      "5f863697aa022dd9",
    ];
    const hashes = released.map((_, i) =>
      createHash("sha256").update(JSON.stringify(data[i])).digest("hex").slice(0, 16),
    );
    expect(hashes).toEqual(released);
    expect(data).toHaveLength(released.length);
  });

  it("have unique ids, and every chapter of any length ends with its only boss", () => {
    expect(new Set(kingsLevels.map((l) => l.id)).size).toBe(kingsLevels.length);
    for (const level of kingsLevels) {
      const last = kingsLevels[level.n]?.chapter !== level.chapter;
      expect(level.kind === "boss").toBe(last);
      expect(level.rules.timeLimit !== undefined).toBe(level.kind === "boss");
    }
  });

  it("chapter 1 teaches one way of thinking after the other", () => {
    const steps = kingsLevels.filter((l) => l.chapter === 1).map((l) => rateKings(l.puzzle)!.steps);
    const first = (reason: keyof (typeof steps)[number]) => steps.findIndex((s) => s[reason] > 0) + 1;
    expect([first("single"), first("line"), first("noRoom"), first("lines"), first("whatIf")]).toEqual([1, 3, 5, 10, 0]);
  });

  it.each(kingsLevels.map((level) => [level.id, level] as const))("%s needs no guess and is won by its own hints in time", (_, level) => {
    const { puzzle, par, effort } = level;
    const rating = rateKings(puzzle)!;
    expect(rating).toMatchObject({ par, effort, steps: { free: 0 } });
    expect(isWhole(puzzle)).toBe(true);
    expect(findSolutions(puzzle, emptyMarks(puzzle.size), 2)).toHaveLength(1);

    const count = Object.values(rating.steps).reduce((a, b) => a + b);
    let session: Session<Marks> = startSession(kingsRules, level);
    for (let i = 0; i < count; i++) {
      const { move } = kingsRules.hint(puzzle, session.board)!;
      session = reduce(kingsRules, level, session, { type: "move", move, now: (i * par * 1000) / count });
    }
    expect([session.phase, session.mistakes]).toEqual(["won", 0]);
    expect(isRight(puzzle, session.board)).toBe(true);
  });
});

describe("Kings rules", () => {
  const level = kingsLevels[9];
  const { puzzle } = level;
  const solution = kingsRules.solve(puzzle, emptyMarks(puzzle.size))!;
  const kings = kingsOn(solution);
  const put = (marks: Marks, mark: 0 | 1 | 2, ...cells: Cell[]) => place(marks, { cells, mark });
  const empty = emptyMarks(puzzle.size);
  const notKing: Cell = [kings[0][0], (kings[0][1] + 1) % puzzle.size];

  it("sets several cells in one move, and one undo takes them back", () => {
    const start = startSession(kingsRules, level);
    const cells: Cell[] = [[0, 0], [0, 1], [0, 2]];
    const s = reduce(kingsRules, level, start, { type: "move", move: { cells, mark: 1 }, now: 1 });
    expect(s.board[0].slice(0, 3)).toEqual([1, 1, 1]);
    expect(reduce(kingsRules, level, s, { type: "undo", now: 2 }).board).toEqual(empty);
    expect(kingsRules.applyMove(puzzle, s.board, { cells, mark: 1 }, {})).toBeNull();
    expect(kingsRules.applyMove(puzzle, empty, { cells: [[-1, 0], [0, 99]], mark: 1 }, {})).toBeNull();
  });

  it("counts kings that attack each other, by row, column, region, and corner", () => {
    const loose = { size: 4, regions: [[0, 0, 1, 1], [0, 0, 1, 1], [2, 2, 3, 3], [2, 2, 3, 3]] };
    const pair = (a: Cell, b: Cell) => kingsRules.violations(loose, put(emptyMarks(4), 2, a, b));
    expect([pair([0, 0], [0, 3]), pair([0, 0], [3, 0]), pair([0, 1], [1, 0]), pair([1, 1], [2, 2])]).toEqual([1, 1, 1, 1]);
    expect(pair([0, 1], [1, 3])).toBe(0);
  });

  it("names the rule that two kings break", () => {
    const loose = { size: 4, regions: [[0, 0, 1, 1], [0, 0, 1, 1], [2, 2, 3, 3], [2, 2, 3, 3]] };
    const kind = (a: Cell, b: Cell) => conflictsOf(loose, put(emptyMarks(4), 2, a, b)).kind;
    expect([kind([0, 0], [0, 1]), kind([0, 0], [1, 0]), kind([0, 1], [1, 0]), kind([1, 1], [2, 2]), kind([0, 1], [1, 3])])
      .toEqual(["row", "column", "region", "touch", null]);
  });

  it("does not win with a king too many or with crosses only", () => {
    expect(kingsRules.status(puzzle, solution, {})).toBe("won");
    expect(kingsRules.status(puzzle, put(solution, 2, notKing), {})).toBe("playing");
    expect(kingsRules.status(puzzle, put(solution, 0, kings[0]), {})).toBe("playing");
  });

  it("finds wrong kings and wrong crosses, and the hint corrects them", () => {
    expect(kingsRules.wrongPlaces(puzzle, put(empty, 2, notKing))).toEqual([notKing.join("-")]);
    expect(kingsRules.hint(puzzle, put(empty, 2, notKing))).toEqual({ move: { cells: [notKing], mark: 1 }, reason: "fixKing" });
    expect(kingsRules.wrongPlaces(puzzle, put(empty, 1, kings[0], notKing))).toEqual([kings[0].join("-")]);
    expect(kingsRules.hint(puzzle, put(empty, 1, kings[0]))).toEqual({ move: { cells: [kings[0]], mark: 2 }, reason: "fixCross" });
  });

  it("wins from any board by hints alone, also a board full of mistakes", () => {
    let board = empty.map((row, r) => row.map((_, c) => ((r + c) % 3) as 0 | 1 | 2));
    for (let i = 0; i < 200 && kingsRules.status(puzzle, board, {}) !== "won"; i++) {
      board = kingsRules.applyMove(puzzle, board, kingsRules.hint(puzzle, board)!.move, {})!.board;
    }
    expect(isRight(puzzle, board)).toBe(true);
  });

  it("accepts every solution of a board that has more than one", () => {
    const loose = { size: 4, regions: [[0, 0, 1, 1], [0, 0, 1, 1], [2, 2, 3, 3], [2, 2, 3, 3]] };
    const all = findSolutions(loose, emptyMarks(4), 9);
    expect(all.length).toBeGreaterThan(1);
    for (const columns of all) {
      const board = place(emptyMarks(4), { cells: columns.map((c, r): Cell => [r, c]), mark: 2 });
      expect(kingsRules.status(loose, board, {})).toBe("won");
      expect(kingsRules.wrongPlaces(loose, board)).toEqual([]);
    }
  });
});

it("makes whole regions with one solution", () => {
  const rng = mkRng(7);
  for (const size of [5, 6, 7, 8]) {
    let puzzle: KingsLevelPuzzle | null = null;
    for (let i = 0; i < 50 && !puzzle; i++) puzzle = makeRegions(size, rng);
    expect(isWhole(puzzle!)).toBe(true);
    expect(findSolutions(puzzle!, emptyMarks(size), 2)).toHaveLength(1);
  }
});
