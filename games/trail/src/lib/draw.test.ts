// @vitest-environment node
import { describe, expect, it } from "vitest";
import { reduce, startSession, type Session } from "@game-center/puzzle-core/game";
import { dragTo, type Drag } from "./draw";
import { trailLevels } from "./levels";
import { linkOf, type TrailLevelPuzzle } from "./reason";
import { trailRules, type TrailBoard, type TrailMove } from "./rules";

// 0 1 2
// 3 4 5
// 6 7 8   numbers: 1 in cell 0, 2 in cell 8
const open: TrailLevelPuzzle = { width: 3, height: 3, numbers: [0, 8], walls: [] };

const links = (...cells: number[]) => cells.slice(1).map((cell, i) => linkOf(cells[i], cell));
/** A drag from the first cell through the others, over a board. */
const drag = (board: TrailBoard, path: number[], puzzle = open): Drag =>
  path.slice(1).reduce((now, cell) => dragTo(puzzle, now, cell), { board, head: path[0], drawn: new Set<string>() } as Drag);

describe("a finger on the board", () => {
  it("draws from cell to cell and rubs out what it goes back over", () => {
    expect(drag([], [0, 1, 2]).board).toEqual(links(0, 1, 2));
    expect(drag([], [0, 1, 2, 1]).board).toEqual(links(0, 1));
  });

  it("stays where it is when the line cannot go there, so no gap appears", () => {
    const walled = { ...open, walls: [[1, 2] as [number, number]] };
    const stopped = drag([], [0, 1, 2, 5], walled);
    expect([stopped.board, stopped.head]).toEqual([links(0, 1), 1]);
    // Another line in the way: cell 4 has both its links.
    const crossed = drag(links(3, 4, 5), [1, 4]);
    expect([crossed.board, crossed.head]).toEqual([links(3, 4, 5), 1]);
    // Two cells away.
    expect(drag([], [0, 2]).board).toEqual([]);
  });

  it("cuts a corner through the cell it clipped, or through the only one that works", () => {
    const from: Drag = { board: [], head: 1, drawn: new Set() };
    expect(dragTo(open, from, 5, 4).board).toEqual(links(1, 4, 5));
    expect(dragTo(open, from, 5, 2).board).toEqual(links(1, 2, 5));
    // Both ways work and none was clipped: nothing to guess.
    expect(dragTo(open, from, 5)).toBe(from);
    const walled = { ...open, walls: [[1, 4] as [number, number]] };
    expect(dragTo(walled, from, 5).board).toEqual(links(1, 2, 5));
    expect(dragTo(walled, from, 5, 4).board).toEqual(links(1, 2, 5));
  });

  it("follows a finished part of the line, and rubs out from an open end", () => {
    const line = links(0, 1, 2, 5);
    // Again from number 1, or from the middle: the line stays.
    expect(drag(line, [0, 1, 2]).board).toEqual(line);
    expect(drag(line, [2, 5]).board).toEqual(line);
    // One cell before the end, on to the end, and further.
    expect(drag(line, [2, 5, 4]).board).toEqual([...line, linkOf(5, 4)]);
    // From the end itself, back.
    expect(drag(line, [5, 2, 1]).board).toEqual(links(0, 1));
  });

  it("backs out of the last number it has just reached", () => {
    expect(drag([], [2, 5, 8]).board).toEqual(links(2, 5, 8));
    expect(drag([], [2, 5, 8, 5]).board).toEqual(links(2, 5));
  });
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
