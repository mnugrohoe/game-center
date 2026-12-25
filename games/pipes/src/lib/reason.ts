/**
 * The bot: it finds the board the way a person does, by ruling out ways a piece can lie. It always takes the
 * easiest way of thinking that gets somewhere and never guesses, so a board it finishes has one solution.
 */
import { SIDES, beside, channels, opposite, turnsOf, type PipesPuzzle } from "./pipes";

export const WAYS = ["border", "beside", "ends", "loop", "cut"] as const;
export type Way = (typeof WAYS)[number];

const COST: Record<Way, number> = { border: 1, beside: 1, ends: 3, loop: 4, cut: 6 };
const SECONDS: Record<Way, number> = { border: 1.5, beside: 1.5, ends: 3, loop: 5, cut: 8 };

export interface Step {
  cell: number;
  way: Way;
  /** The pieces that explain the step; empty when no few pieces do. */
  because: number[];
}

/** The ways each piece can still lie. */
type Options = number[][];

const one = (mask: number) => (mask & (mask - 1)) === 0;

/*
 * The loop and cut ways look at pipes, not cells: a bridge holds two. A cell has six nodes: its two channels, and
 * one per side for a bridge of bends whose way is not yet known, so that nothing is joined through it.
 */
const NODES = 6;
const cellOf = (node: number) => Math.floor(node / NODES);

/** The node that the side of a cell belongs to, as far as the ways it can still lie agree on it. */
function nodeOf(ways: readonly number[], cell: number, side: number): number {
  // anything but a bridge is one pipe, however it lies
  if (channels(ways[0]).length === 1) return cell * NODES;
  const found = ways.map((mask) => channels(mask).findIndex((open) => open & side));
  return cell * NODES + (found.every((channel) => channel === found[0]) ? Math.max(found[0], 0) : 2 + SIDES.indexOf(side as 1));
}

/** Two pipes are surely joined when every way one of the cells can lie opens to the other. */
function sureLinks(puzzle: PipesPuzzle, options: Options, without: number): number[][] {
  const links: number[][] = Array.from({ length: options.length * NODES }, () => []);
  options.forEach((ways, cell) => {
    for (const side of SIDES) {
      const next = beside(puzzle, cell, side);
      if (next < 0 || cell === without || next === without || !ways.every((mask) => mask & side)) continue;
      const [a, b] = [nodeOf(ways, cell, side), nodeOf(options[next], next, opposite(side))];
      if (!links[a].includes(b)) links[a].push(b);
      if (!links[b].includes(a)) links[b].push(a);
    }
  });
  return links;
}

function reach(links: number[][], from: number): Set<number> {
  const found = new Set([from]);
  for (const node of found) for (const next of links[node]) found.add(next);
  return found;
}

/** The pieces that rule out `mask` for this cell by this way of thinking, or null when it stays possible. */
function against(puzzle: PipesPuzzle, options: Options, cell: number, mask: number, way: Way): number[] | null {
  const open = SIDES.filter((side) => mask & side);
  if (way === "border") return open.some((side) => beside(puzzle, cell, side) < 0) ? [] : null;
  if (way === "beside") {
    for (const side of SIDES) {
      const next = beside(puzzle, cell, side);
      if (next < 0) continue;
      const need = Boolean(mask & side);
      if (!options[next].some((other) => Boolean(other & opposite(side)) === need)) return [next];
    }
    return null;
  }
  if (way === "ends") {
    if (!one(mask) || options.length < 3) return null;
    const next = beside(puzzle, cell, mask);
    return next >= 0 && one(options[next][0]) ? [next] : null;
  }
  const links = sureLinks(puzzle, options, cell);
  /** Joins the pipes of this piece, lying this way, to the pipes beside it, one by one. */
  const pipes = channels(mask).map((pipe, channel) => ({
    node: cell * NODES + channel,
    joins: SIDES.flatMap((side) => {
      const next = pipe & side ? beside(puzzle, cell, side) : -1;
      return next < 0 ? [] : [nodeOf(options[next], next, opposite(side))];
    }),
  }));
  const add = (a: number, b: number) => (links[a].push(b), links[b].push(a));
  if (way === "loop") {
    for (const { node, joins } of pipes) {
      for (const next of joins) {
        const group = reach(links, node);
        if (group.has(next)) {
          const other = joins.find((join) => join !== next && group.has(join));
          return [...new Set([cellOf(next), cellOf(other ?? next)])].filter((at) => at !== cell);
        }
        add(node, next);
      }
    }
    return null;
  }
  // cut: with the piece like this, a group of pipes is closed although others are left over
  for (const { node, joins } of pipes) for (const next of joins) add(node, next);
  const total = options.reduce((sum, ways) => sum + channels(ways[0]).length, 0);
  for (const { node } of pipes) {
    const group = reach(links, node);
    if (group.size >= total) continue;
    const closed = [...group].every((at) => {
      const here = cellOf(at);
      if (here === cell) return true;
      // a bridge of bends not yet settled may still join anything
      if (at % NODES >= 2) return false;
      const ways = options[here].filter((other) =>
        SIDES.every((side) => beside(puzzle, here, side) !== cell || Boolean(other & side) === Boolean(mask & opposite(side))),
      );
      return ways.every((other) => {
        const open = channels(other)[at % NODES] ?? 0;
        return SIDES.every(
          (side) =>
            !(open & side) ||
            links[at].some((to) => cellOf(to) === beside(puzzle, here, side)),
        );
      });
    });
    if (closed) return [...new Set([...group].map(cellOf))].filter((at) => at !== cell);
  }
  return null;
}

/** Rules out ways of one piece, by the easiest way of thinking that can. Null: stuck or done. */
function step(puzzle: PipesPuzzle, options: Options): Step | null {
  for (const way of WAYS) {
    for (let cell = 0; cell < options.length; cell++) {
      if (options[cell].length < 2) continue;
      const found: number[] = [];
      const left = options[cell].filter((mask) => {
        const why = against(puzzle, options, cell, mask, way);
        if (why) found.push(...why);
        return !why;
      });
      if (left.length === options[cell].length || left.length === 0) continue;
      options[cell] = left;
      const because = [...new Set(found)];
      return { cell, way, because: because.length > 4 ? [] : because };
    }
  }
  return null;
}

export interface Solution {
  /** False when the board cannot be finished without guessing. */
  done: boolean;
  /** How every piece lies; only right when done. */
  masks: number[];
  /** In the order found. */
  steps: Step[];
}

/** `known` are pieces that are already right, by cell. */
export function solveByThinking(puzzle: PipesPuzzle, known: ReadonlyMap<number, number> = new Map()): Solution {
  const options = puzzle.pieces.map((mask, cell) => (known.has(cell) ? [known.get(cell)!] : turnsOf(mask)));
  const steps: Step[] = [];
  for (let next = step(puzzle, options); next; next = step(puzzle, options)) steps.push(next);
  return { done: options.every((ways) => ways.length === 1), masks: options.map((ways) => ways[0]), steps };
}

export interface Rating {
  effort: number;
  par: number;
  steps: Record<Way, number>;
}

export function ratePipes(puzzle: PipesPuzzle): Rating | null {
  const { done, steps } = solveByThinking(puzzle);
  if (!done) return null;
  const count = Object.fromEntries(WAYS.map((way) => [way, steps.filter((s) => s.way === way).length])) as Record<Way, number>;
  return {
    effort: steps.reduce((sum, { way }) => sum + COST[way], 0),
    par: Math.round(puzzle.pieces.length + steps.reduce((sum, { way }) => sum + SECONDS[way], 0)),
    steps: count,
  };
}

export const hardestWay = ({ steps }: Rating): Way => [...WAYS].reverse().find((way) => steps[way] > 0) ?? "border";
