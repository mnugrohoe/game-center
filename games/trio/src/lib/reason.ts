/**
 * Finds trios the way a person does: take two cards, think of the third, look for it.
 * Used for hints and as the bot that rates levels.
 */
import type { CardType } from "./types";
import { completeTrio } from "./solver";

export interface TrioPuzzle {
  cards: CardType[];
}
/** Places on the board, lowest first. */
export type Triple = [number, number, number];

const FEATURES = ["symbol", "color", "texture", "count"] as const;

/** In how many features the three cards differ, 1 to 4: the more, the harder to see. */
export type Difference = 1 | 2 | 3 | 4;

/** Seconds to judge one pair of cards, by how many features change on the board. Bot estimates. */
const PAIR_SECONDS = [0, 0.4, 0.8, 1.2, 1.6];
/** How much harder a trio is to notice than one with a single difference. */
const COST: Record<Difference, number> = { 1: 1, 2: 1.6, 3: 2.4, 4: 3.2 };
/** Three taps. */
const TAP_SECONDS = 3;

/** The first feature in which two cards match and the third does not, or undefined when the three are a trio. */
export const mismatchOf = (cards: readonly CardType[]): (typeof FEATURES)[number] | undefined =>
  FEATURES.find((feature) => new Set(cards.map((card) => card[feature])).size === 2);

export const keyOf = (triple: readonly number[]): string => [...triple].sort((a, b) => a - b).join("-");

export function allTrios(cards: readonly CardType[]): Triple[] {
  const placeOf = new Map(cards.map((card, i) => [card.id, i]));
  const out: Triple[] = [];
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const k = placeOf.get(completeTrio(cards[i], cards[j]).id);
      if (k !== undefined && k > j) out.push([i, j, k]);
    }
  }
  return out;
}

export const differenceOf = (cards: readonly CardType[], [a, b]: Triple): Difference =>
  FEATURES.filter((feature) => cards[a][feature] !== cards[b][feature]).length as Difference;

/** The trios not found yet, easiest first. */
export function triosLeft({ cards }: TrioPuzzle, found: readonly Triple[]): Triple[] {
  const known = new Set(found.map(keyOf));
  return allTrios(cards)
    .filter((triple) => !known.has(keyOf(triple)))
    .sort((a, b) => differenceOf(cards, a) - differenceOf(cards, b));
}

export interface Rating {
  effort: number;
  /** Estimated solving time in seconds. */
  par: number;
  /** How many of the trios the bot takes have each number of differences. */
  steps: Record<Difference, number>;
}

/** Takes the easiest trio again and again. Null when the board has fewer trios than the target. */
export function rateTrios(puzzle: TrioPuzzle, target: number): Rating | null {
  const { cards } = puzzle;
  const changing = FEATURES.filter((feature) => new Set(cards.map((card) => card[feature])).size > 1).length;
  const pairs = (cards.length * (cards.length - 1)) / 2;
  const found: Triple[] = [];
  const steps: Rating["steps"] = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let effort = 0;
  while (found.length < target) {
    const left = triosLeft(puzzle, found);
    if (left.length === 0) return null;
    // Every trio can be met through any of its three pairs, so more trios on the board mean a shorter search.
    const chances = left.reduce((sum, triple) => sum + 3 / COST[differenceOf(cards, triple)], 0);
    effort += (Math.max(1, pairs / chances)) * PAIR_SECONDS[changing];
    steps[differenceOf(cards, left[0])]++;
    found.push(left[0]);
  }
  return { effort: Math.round(effort * 10) / 10, par: Math.round(5 + effort + target * TAP_SECONDS), steps };
}
