/** Makes puzzles: a full board first, then digits are taken away while only one answer stays possible. */
import { shuffle } from "@game-center/puzzle-core";
import type { RngFn } from "@game-center/puzzle-core/types";
import { bit, candidatesOf, count, digitsOf, shapeOf, type Size } from "./grid";
import type { SudokuLevelPuzzle } from "./reason";

/** Up to `limit` answers. `rng` mixes the order of the digits, for a new full board. */
export function findAnswers(size: Size, values: readonly number[], limit: number, rng?: RngFn): number[][] {
  const shape = shapeOf(size);
  const board = [...values];
  // Digits that already break a rule have no answer.
  if (board.some((v, i) => v && shape.peers[i].some((peer) => board[peer] === v))) return [];
  const cand = candidatesOf(shape, board);
  const answers: number[][] = [];
  const search = (): void => {
    let best = -1;
    let fewest = size + 1;
    for (let i = 0; i < board.length; i++) {
      if (board[i]) continue;
      const n = count(cand[i]);
      if (n < fewest) [best, fewest] = [i, n];
      if (n <= 1) break;
    }
    if (best < 0) return void answers.push([...board]);
    const digits = rng ? shuffle(digitsOf(cand[best]), rng) : digitsOf(cand[best]);
    for (const digit of digits) {
      const changed = shape.peers[best].filter((peer) => !board[peer] && cand[peer] & bit(digit));
      board[best] = digit;
      for (const peer of changed) cand[peer] &= ~bit(digit);
      search();
      board[best] = 0;
      for (const peer of changed) cand[peer] |= bit(digit);
      if (answers.length >= limit) return;
    }
  };
  search();
  return answers;
}

/**
 * A puzzle with one answer and at least `givens` digits, or fewer are not possible to take away. Digits leave in
 * pairs that mirror each other through the middle, as in a printed puzzle.
 */
export function makeSudoku(size: Size, givens: number, rng: RngFn): SudokuLevelPuzzle | null {
  const [full] = findAnswers(size, Array(size * size).fill(0), 1, rng);
  const values = [...full];
  const order = shuffle(Array.from({ length: Math.ceil(values.length / 2) }, (_, i) => i), rng);
  let left = values.length;
  for (const cell of order) {
    const pair = [...new Set([cell, values.length - 1 - cell])];
    if (left - pair.length < givens) continue;
    const kept = pair.map((i) => values[i]);
    for (const i of pair) values[i] = 0;
    if (findAnswers(size, values, 2).length === 1) left -= pair.length;
    else pair.forEach((i, k) => (values[i] = kept[k]));
  }
  return { size, givens: values };
}
