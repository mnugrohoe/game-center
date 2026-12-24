/** Solving a puzzle the way a player thinks: one step at a time, always with the lightest technique that works. */
import { bit, candidatesOf, shapeOf, type Spec } from "./grid";
import { TECHNIQUES, type State, type Step, type Technique } from "./techniques";

export interface SudokuLevelPuzzle extends Spec {
  /** Row by row; 0 is an empty cell. */
  givens: number[];
}

export const stateOf = (spec: Spec, values: readonly number[]): State => {
  const shape = shapeOf(spec);
  return { shape, values: [...values], cand: candidatesOf(shape, values) };
};

export function applyStep(state: State, { place, remove }: Step): void {
  for (const [cell, digit] of remove) state.cand[cell] &= ~bit(digit);
  if (!place) return;
  state.values[place.cell] = place.digit;
  state.cand[place.cell] = 0;
  for (const peer of state.shape.peers[place.cell]) state.cand[peer] &= ~bit(place.digit);
}

/** The lightest step from here, using the techniques up to number `limit`. */
export function findStep(state: State, limit = TECHNIQUES.length): { technique: Technique; step: Step } | null {
  for (const technique of TECHNIQUES.slice(0, limit)) {
    const step = technique.find(state);
    if (step) return { technique, step };
  }
  return null;
}

export interface Rating {
  /** Uses of each technique, by id. */
  steps: Record<string, number>;
  /** The sum of the cost of every step. */
  effort: number;
  /** A normal solving time, in seconds. */
  par: number;
  /** The number of the heaviest technique needed, from 1. */
  hardest: number;
}

/** Null when the techniques up to `limit` are not enough: such a puzzle would need a guess. */
export function rateSudoku(puzzle: SudokuLevelPuzzle, limit = TECHNIQUES.length): Rating | null {
  const state = stateOf(puzzle, puzzle.givens);
  const steps: Record<string, number> = {};
  let effort = 0;
  let hardest = 0;
  while (state.values.includes(0)) {
    const found = findStep(state, limit);
    if (!found) return null;
    applyStep(state, found.step);
    steps[found.technique.id] = (steps[found.technique.id] ?? 0) + 1;
    effort += found.technique.cost;
    hardest = Math.max(hardest, TECHNIQUES.indexOf(found.technique) + 1);
  }
  return { steps, effort, par: Math.ceil((effort * 2.5) / 10) * 10, hardest };
}

export interface NextDigit {
  cell: number;
  digit: number;
  /** The heaviest technique on the way to this digit. */
  technique: string;
  because: number[];
}

/** The next digit that can be proven from the digits on the board. All of them must be right. */
export function nextDigit(puzzle: Spec, values: readonly number[]): NextDigit | null {
  const state = stateOf(puzzle, values);
  let heaviest: { technique: Technique; step: Step } | null = null;
  for (let found = findStep(state); found; found = findStep(state)) {
    if (!heaviest || found.technique.cost > heaviest.technique.cost) heaviest = found;
    applyStep(state, found.step);
    const { place } = found.step;
    if (place) return { ...place, technique: heaviest.technique.id, because: heaviest.step.because };
  }
  return null;
}
