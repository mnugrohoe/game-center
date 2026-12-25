// @vitest-environment node
import { describe, expect, it } from "vitest";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import { dragTo, tap, type Drag } from "./draw";
import { trailLevels } from "./levels";
import { lineOf, linkOf, linksOf, type TrailLevelPuzzle } from "./reason";
import { trailRules, type TrailBoard, type TrailMove } from "./rules";

// 0 1 2
// 3 4 5
// 6 7 8   numbers: 1 in cell 0, 2 in cell 8
const open: TrailLevelPuzzle = { width: 3, height: 3, numbers: [0, 8], walls: [] };

/** A drag that starts at the end of a line and goes through the cells. */
const drag = (line: number[], path: number[], puzzle = open): Drag =>
  path.reduce((now, cell) => dragTo(puzzle, now, cell), { line } as Drag);

describe("a finger on the board", () => {
  it("draws from the end of the line, and cuts it back to any of its own cells", () => {
    expect(drag([0], [1, 2]).line).toEqual([0, 1, 2]);
    expect(drag([0], [1, 2, 1]).line).toEqual([0, 1]);
    expect(drag([0, 1, 2, 5, 4], [1]).line).toEqual([0, 1]);
    expect(drag([0, 1, 2], [0]).line).toEqual([0]);
  });

  it("stays where it is when the line cannot go there, so no gap appears", () => {
    const walled = { ...open, walls: [[1, 2] as [number, number]] };
    expect(drag([0], [1, 2, 5], walled).line).toEqual([0, 1]);
    // Two cells away.
    expect(drag([0], [2]).line).toEqual([0]);
  });

  it("goes no further than the last number, and backs out of it", () => {
    expect(drag([0, 1, 2, 5], [8, 7]).line).toEqual([0, 1, 2, 5, 8]);
    expect(drag([0, 1, 2, 5, 8], [5]).line).toEqual([0, 1, 2, 5]);
  });

  it("cuts a corner through the cell it clipped, or through the only one that works", () => {
    const from: Drag = { line: [0, 1] };
    expect(dragTo(open, from, 5, 4).line).toEqual([0, 1, 4, 5]);
    expect(dragTo(open, from, 5, 2).line).toEqual([0, 1, 2, 5]);
    // Both ways work and none was clipped: nothing to guess.
    expect(dragTo(open, from, 5)).toBe(from);
    const walled = { ...open, walls: [[1, 4] as [number, number]] };
    expect(dragTo(walled, from, 5).line).toEqual([0, 1, 2, 5]);
    expect(dragTo(walled, from, 5, 4).line).toEqual([0, 1, 2, 5]);
  });

  it("taps the next cell to draw and a cell of the line to cut it back", () => {
    expect(tap(open, [0], 1)).toEqual([0, 1]);
    expect(tap(open, [0, 1, 2], 0)).toEqual([0]);
    expect(tap(open, [0, 1, 2], 2)).toEqual([0, 1, 2]);
    // Not next to the end.
    expect(tap(open, [0, 1], 8)).toEqual([0, 1]);
  });

  it("reads the line from number 1 and leaves out what is not joined to it", () => {
    expect(lineOf(open, [linkOf(4, 5), linkOf(1, 2), linkOf(0, 1)])).toEqual([0, 1, 2]);
    expect(lineOf(open, [])).toEqual([0]);
    expect(linksOf([0, 1, 2])).toEqual([linkOf(0, 1), linkOf(1, 2)]);
  });
});

it("rubs out a line that left the answer and goes on from the right part, by hints", () => {
  const level = trailLevels[9];
  const { puzzle } = level;
  const path = lineOf(puzzle, trailRules.solve(puzzle, [])!);
  // Follow the answer for a few cells, then leave it.
  let right = [path[0]];
  let wrong: number[] | null = null;
  for (let i = 1; i < path.length && !wrong; i++) {
    const side = [1, -1, puzzle.width, -puzzle.width]
      .map((step) => tap(puzzle, right, right[right.length - 1] + step))
      .find((line) => line.length > right.length && line[line.length - 1] !== path[i]);
    if (side) wrong = side;
    else right = [...right, path[i]];
  }
  const hint = trailRules.hint(puzzle, linksOf(wrong!))!;
  expect([hint.reason, hint.move]).toEqual(["fixLink", { add: [], remove: [linkOf(right[right.length - 1], wrong![wrong!.length - 1])] }]);
  expect(lineOf(puzzle, trailRules.hint(puzzle, linksOf(right))!.move.add.concat(linksOf(right)))).toEqual(path.slice(0, right.length + 1));
});

it("counts no mistake when a wrong line is backed up and drawn again in one drag", () => {
  const level = trailLevels[9];
  const { puzzle } = level;
  const answer = trailRules.solve(puzzle, [])!;
  // Two numbers that are not one after the other, joined by the only kind of wrong line that is always possible here:
  // a line that leaves the answer.
  const wrong = [...Array(puzzle.width * puzzle.height).keys()]
    .flatMap((a) => [a + 1, a + puzzle.width].map((b) => [a, b] as const))
    .map(([a, b]) => ({ link: linkOf(a, b), next: trailRules.applyMove(puzzle, [], { add: [linkOf(a, b)], remove: [] }, {}) }))
    .find(({ link, next }) => next && !answer.includes(link) && trailRules.violations(puzzle, next.board) > 0)!;
  const move = (session: Session<TrailBoard>, change: TrailMove) =>
    reduce(trailRules, level, session, { type: "move", move: change, now: 1 });
  let session = move(startSession(trailRules, level), { add: [wrong.link], remove: [] });
  session = move(session, { add: [answer[0]], remove: [wrong.link] });
  session = move(session, { add: [answer[1]], remove: [] });
  expect(session.mistakes).toBe(0);
});
