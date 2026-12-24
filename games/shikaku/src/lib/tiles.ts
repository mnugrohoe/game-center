/**
 * Makes boards for the levels: random rectangles are laid until the board is full, then the numbers are moved
 * until the bot can finish it, so that it has one solution. The old generator in generator.ts cuts the board
 * with straight lines and stays for the sandbox.
 */
import type { RngFn } from "@game-center/puzzle-core/types";
import { covers, overlaps, rateShikaku, type Box, type Rating, type ShikakuLevelPuzzle } from "./reason";

/** How often a size is picked. A size that is not listed only comes from laying or merging in a corner. */
const SIZE_WEIGHT: Record<number, number> = { 2: 1, 3: 2, 4: 4, 5: 2, 6: 4, 7: 1, 8: 3, 9: 2, 10: 2, 12: 2 };
/** A rectangle one cell wide is picked less often: many of them make a board look striped. */
const STRIP_WEIGHT = 0.4;
/** Numbers 2 are merged away until they are at most this share. */
const SMALL_SHARE = 0.15;
const NUMBER_MOVES = 40;

const pick = <T>(list: T[], rng: RngFn): T => list[Math.floor(rng() * list.length)];
const isSmall = (box: Box): boolean => box.w * box.h === 2;

/** The largest rectangle grows with the board, so small boards are not half one rectangle. */
export const maxArea = (width: number, height: number): number =>
  Math.max(6, Math.min(12, Math.floor((width * height) / 6)));

function pickBySize(fits: Box[], rng: RngFn): Box {
  const count = new Map<number, number>();
  for (const { w, h } of fits) count.set(w * h, (count.get(w * h) ?? 0) + 1);
  const weights = fits.map(({ w, h }) =>
    ((SIZE_WEIGHT[w * h] ?? 0) / count.get(w * h)!) * (w === 1 || h === 1 ? STRIP_WEIGHT : 1),
  );
  let target = rng() * weights.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < fits.length - 1 && (target -= weights[i]) > 0) i++;
  return fits[i];
}

/** Lays rectangles of 2 cells or more. Where a lone cell is left, its neighbours are cleared and laid again. */
function lay(width: number, height: number, largest: number, rng: RngFn): Box[] | null {
  let boxes: Box[] = [];
  const lone = new Set<number>();
  for (let round = 0; round < 2000; round++) {
    const open: number[] = [];
    for (let cell = 0; cell < width * height; cell++) {
      if (!lone.has(cell) && !boxes.some((box) => covers(box, cell % width, Math.floor(cell / width)))) open.push(cell);
    }
    if (open.length > 0) {
      const cell = pick(open, rng);
      const [cx, cy] = [cell % width, Math.floor(cell / width)];
      const fits: Box[] = [];
      for (let w = 1; w <= largest; w++) {
        for (let h = w === 1 ? 2 : 1; w * h <= largest; h++) {
          for (let y = Math.max(0, cy - h + 1); y <= Math.min(cy, height - h); y++) {
            for (let x = Math.max(0, cx - w + 1); x <= Math.min(cx, width - w); x++) {
              const box = { x, y, w, h };
              if (!boxes.some((other) => overlaps(other, box))) fits.push(box);
            }
          }
        }
      }
      if (fits.length > 0) boxes.push(pickBySize(fits, rng));
      else lone.add(cell);
      continue;
    }
    if (lone.size === 0) return boxes;
    const cell = pick([...lone], rng);
    const [x, y] = [cell % width, Math.floor(cell / width)];
    boxes = boxes.filter((box) => ![[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].some(([nx, ny]) => covers(box, nx, ny)));
    lone.clear();
  }
  return null;
}

/** Joins a 2 with a neighbour when both make one rectangle, preferring one that is wider than one cell. */
function mergeSmall(boxes: Box[], largest: number, rng: RngFn): Box[] {
  const out = [...boxes];
  while (out.filter(isSmall).length > SMALL_SHARE * out.length) {
    const joins = out.flatMap((a, i) =>
      !isSmall(a)
        ? []
        : out.flatMap((b, j) => {
            const x = Math.min(a.x, b.x);
            const y = Math.min(a.y, b.y);
            const w = Math.max(a.x + a.w, b.x + b.w) - x;
            const h = Math.max(a.y + a.h, b.y + b.h) - y;
            const whole = i !== j && w * h === a.w * a.h + b.w * b.h && w * h <= largest;
            return whole ? [{ i, j, box: { x, y, w, h } }] : [];
          }),
    );
    if (joins.length === 0) break;
    const solid = joins.filter(({ box }) => box.w > 1 && box.h > 1);
    const { i, j, box } = pick(solid.length > 0 ? solid : joins, rng);
    out[i] = box;
    out.splice(j, 1);
  }
  return out;
}

/** Null when no numbers were found that leave one solution. */
export function makePuzzle(
  width: number,
  height: number,
  rng: RngFn,
): { puzzle: ShikakuLevelPuzzle; rating: Rating; boxes: Box[] } | null {
  const largest = maxArea(width, height);
  const laid = lay(width, height, largest, rng);
  if (!laid) return null;
  const boxes = mergeSmall(laid, largest, rng);
  const numberIn = ({ x, y, w, h }: Box) => ({
    x: x + Math.floor(rng() * w),
    y: y + Math.floor(rng() * h),
    area: w * h,
  });
  const puzzle = { width, height, clues: boxes.map(numberIn) };
  for (let move = 0; move <= NUMBER_MOVES; move++) {
    // Rated in reading order, the order a level is stored in: the bot goes through the numbers in turn.
    const ordered = { width, height, clues: [...puzzle.clues].sort((a, b) => a.y - b.y || a.x - b.x) };
    const rating = rateShikaku(ordered, false);
    if (rating) return { puzzle: ordered, rating, boxes };
    const i = Math.floor(rng() * boxes.length);
    puzzle.clues[i] = numberIn(boxes[i]);
  }
  return null;
}
