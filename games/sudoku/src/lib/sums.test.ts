// @vitest-environment node
import { expect, it } from "vitest";
import { sumsOf } from "./sums";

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
