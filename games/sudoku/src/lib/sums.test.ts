// @vitest-environment node
import { expect, it } from "vitest";
import { shapeOf } from "./grid";
import { leftoverOf, sumsOf } from "./sums";

const cages = [
  { sum: 7, cells: [0, 1] },
  { sum: 3, cells: [2, 3] },
  { sum: 9, cells: [4, 5, 6] },
];

it("adds up the touched cages and the numbers in the picked cells", () => {
  expect(sumsOf(cages, [3, 0, 1, 0, 0, 0, 0], [0, 2])).toMatchObject({ total: 10, cells: 4, filled: 4, count: 2, broken: [] });
  expect(sumsOf(cages, [3, 0, 0, 0, 0, 0, 0], [])).toMatchObject({ cages: [], total: 0, filled: 0 });
});

it("names a cage that is full with another sum, or already over it", () => {
  expect(sumsOf(cages, [3, 2, 0, 0, 0, 0, 0], [0]).broken).toEqual([{ sum: 7, has: 5 }]);
  expect(sumsOf(cages, [0, 0, 4, 0, 0, 0, 0], [2]).broken).toEqual([{ sum: 3, has: 4 }]);
});

// Two rows of a 9×9, a to i and j to r, with the cages jab, cd, efg, and hir.
const [a, b, c, d, e, f, g, h, i, j, r] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 17];
const four = [
  { sum: 9, cells: [a, b, j] },
  { sum: 9, cells: [c, d] },
  { sum: 18, cells: [e, f, g] },
  { sum: 21, cells: [h, i, r] },
];
const shape = shapeOf({ size: 9, cages: four });

it("finds what sticks out of a row the cages cover", () => {
  expect(leftoverOf(shape, four)).toEqual({ cells: [j, r], sum: 57 - 45, side: "out", sets: [[5, 7], [4, 8], [3, 9]] });
});

it("finds the cells of a row the cages leave open", () => {
  expect(leftoverOf(shape, [four[1], four[2]])).toMatchObject({ cells: [a, b, h, i], sum: 45 - 27, side: "in" });
  // Seven cells left say too little.
  expect(leftoverOf(shape, [four[1]])).toBeNull();
  const most = [{ sum: 30, cells: [a, b, c, d] }, { sum: 8, cells: [e, f, g] }];
  expect(leftoverOf(shapeOf({ size: 9, cages: most }), most)).toMatchObject({ cells: [h, i], sum: 45 - 38, side: "in" });
  expect(leftoverOf(shape, [])).toBeNull();
});
