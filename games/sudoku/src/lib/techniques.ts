/**
 * Every way of thinking the game knows, from the lightest to the heaviest. The rating, the hints, the level builder,
 * and the sandbox all read this list. None of them guesses: each step is a proof from the candidates.
 */
import { bit, choose, count, digitsOf, sumSets, type Shape } from "./grid";
import { support } from "./clues";

export interface State {
  shape: Shape;
  values: number[];
  cand: number[];
}

export type Removal = [cell: number, digit: number];

export interface Step {
  place?: { cell: number; digit: number };
  remove: Removal[];
  /** The cells of the pattern. */
  because: number[];
}

export interface Technique {
  id: string;
  name: string;
  /** How heavy one use of it is. */
  cost: number;
  find: (state: State) => Step | null;
}

type Node = [cell: number, digit: number];

const has = ({ cand }: State, cell: number, digit: number): boolean => (cand[cell] & bit(digit)) !== 0;
const spots = (state: State, unit: readonly number[], digit: number): number[] => unit.filter((cell) => has(state, cell, digit));
const sees = ({ shape }: State, a: number, b: number): boolean => shape.peers[a].includes(b);
const allDigits = ({ shape }: State): number[] => Array.from({ length: shape.size }, (_, i) => i + 1);
const unionOf = ({ cand }: State, cells: readonly number[]): number => cells.reduce((mask, cell) => mask | cand[cell], 0);
const rowOf = ({ shape }: State, cell: number): number => Math.floor(cell / shape.size);
const colOf = ({ shape }: State, cell: number): number => cell % shape.size;

/** A step that removes something, or nothing. */
const removing = (state: State, remove: Removal[], because: number[]): Step | null => {
  const real = remove.filter(([cell, digit]) => has(state, cell, digit));
  return real.length > 0 ? { remove: real, because } : null;
};
const placing = (cell: number, digit: number, because: number[]): Step => ({ place: { cell, digit }, remove: [], because });

/** Removes `digit` from every cell that sees all of `cells`. */
const seenByAll = (state: State, cells: readonly number[], digit: number): Removal[] =>
  state.cand.flatMap((_, cell): Removal[] =>
    !cells.includes(cell) && has(state, cell, digit) && cells.every((other) => sees(state, cell, other)) ? [[cell, digit]] : [],
  );

/* Singles */

function fullHouse(state: State): Step | null {
  for (const unit of state.shape.units) {
    const empty = unit.filter((cell) => !state.values[cell]);
    if (empty.length === 1 && count(state.cand[empty[0]]) === 1) {
      return placing(empty[0], digitsOf(state.cand[empty[0]])[0], unit.filter((cell) => cell !== empty[0]));
    }
  }
  return null;
}

function hiddenSingle(state: State): Step | null {
  // A box is the easiest place to look.
  const { boxes, rows, cols, diagonals } = state.shape;
  for (const unit of [...boxes, ...rows, ...cols, ...diagonals]) {
    for (const digit of allDigits(state)) {
      const at = spots(state, unit, digit);
      if (at.length === 1) return placing(at[0], digit, unit.filter((cell) => cell !== at[0]));
    }
  }
  return null;
}

function nakedSingle(state: State): Step | null {
  const cell = state.cand.findIndex((mask) => count(mask) === 1);
  return cell < 0 ? null : placing(cell, digitsOf(state.cand[cell])[0], state.shape.peers[cell].filter((peer) => state.values[peer]));
}

/* The extra rules of a variant */

/** The last open cell of a cage takes what the sum still asks for. */
function cageSingle(state: State): Step | null {
  for (const { sum, cells } of state.shape.cages) {
    const open = cells.filter((cell) => !state.values[cell]);
    if (open.length !== 1) continue;
    const digit = sum - cells.reduce((total, cell) => total + state.values[cell], 0);
    if (digit > 0 && has(state, open[0], digit)) return placing(open[0], digit, cells.filter((cell) => cell !== open[0]));
  }
  return null;
}

/** Only the digits of a set that reaches the sum of a cage stay in it. */
function cageSums(state: State): Step | null {
  for (const { sum, cells } of state.shape.cages) {
    const open = cells.filter((cell) => !state.values[cell]);
    if (open.length === 0) continue;
    const rest = sum - cells.reduce((total, cell) => total + state.values[cell], 0);
    const all = unionOf(state, open);
    const sets = sumSets(state.shape.size, open.length, rest).filter(
      (set) => (set & all) === set && open.every((cell) => state.cand[cell] & set),
    );
    const allowed = sets.reduce((mask, set) => mask | set, 0);
    const step = removing(state, open.flatMap((cell) => digitsOf(state.cand[cell] & ~allowed).map((d): Removal => [cell, d])), cells);
    if (step) return step;
  }
  return null;
}

/** Along a thermometer every digit is higher than the one before it. */
function thermoOrder(state: State): Step | null {
  const lowest = (cell: number) => state.values[cell] || digitsOf(state.cand[cell])[0];
  const highest = (cell: number) => state.values[cell] || digitsOf(state.cand[cell]).at(-1)!;
  for (const thermo of state.shape.thermos) {
    const remove: Removal[] = [];
    let below = 0;
    for (const cell of thermo) {
      for (const d of digitsOf(state.cand[cell])) if (d <= below) remove.push([cell, d]);
      below = Math.max(below + 1, lowest(cell));
    }
    let above = state.shape.size + 1;
    for (const cell of [...thermo].reverse()) {
      for (const d of digitsOf(state.cand[cell])) if (d >= above) remove.push([cell, d]);
      above = Math.min(above - 1, highest(cell));
    }
    const step = removing(state, remove, thermo);
    if (step) return step;
  }
  return null;
}

/** A dot, sign, line, arrow, or outside clue: only the digits that can still keep it stay. */
const clue = (id: string) => (state: State): Step | null => {
  for (const one of state.shape.clues) {
    if (one.id !== id) continue;
    const masks = one.cells.map((cell) => (state.values[cell] ? bit(state.values[cell]) : state.cand[cell]));
    const kept = support(one, masks);
    const remove = one.cells.flatMap((cell, i) =>
      state.values[cell] ? [] : digitsOf(state.cand[cell] & ~kept[i]).map((d): Removal => [cell, d]),
    );
    const step = removing(state, remove, one.cells);
    if (step) return step;
  }
  return null;
};

/** A row, column, or box always adds up to the same: its cages leave the last cell no choice. */
function fortyFive(state: State): Step | null {
  const { units, cages, size } = state.shape;
  if (cages.length === 0) return null;
  for (const unit of units) {
    const inside = cages.filter((cage) => cage.cells.every((cell) => unit.includes(cell)));
    const covered = new Set(inside.flatMap((cage) => cage.cells));
    const rest = unit.filter((cell) => !covered.has(cell));
    const open = rest.filter((cell) => !state.values[cell]);
    if (inside.length === 0 || open.length !== 1) continue;
    const digit =
      (size * (size + 1)) / 2 -
      inside.reduce((total, cage) => total + cage.sum, 0) -
      rest.reduce((total, cell) => total + state.values[cell], 0);
    if (digit > 0 && has(state, open[0], digit)) return placing(open[0], digit, unit.filter((cell) => cell !== open[0]));
  }
  return null;
}

/* A digit locked into the meeting of a box and a line */

function locked(state: State, from: number[][], to: number[][]): Step | null {
  for (const unit of from) {
    for (const digit of allDigits(state)) {
      const at = spots(state, unit, digit);
      if (at.length < 2) continue;
      for (const other of to) {
        if (!at.every((cell) => other.includes(cell))) continue;
        const step = removing(state, other.filter((cell) => !unit.includes(cell)).map((cell) => [cell, digit]), at);
        if (step) return step;
      }
    }
  }
  return null;
}
const pointing = (state: State) => locked(state, state.shape.boxes, [...state.shape.rows, ...state.shape.cols]);
const claiming = (state: State) => locked(state, [...state.shape.rows, ...state.shape.cols], state.shape.boxes);

/* Subsets: k cells that hold k digits */

const nakedSet = (k: number) => (state: State): Step | null => {
  for (const unit of state.shape.units) {
    const open = unit.filter((cell) => state.cand[cell]);
    if (open.length <= k) continue;
    for (const cells of choose(open.filter((cell) => count(state.cand[cell]) <= k), k)) {
      const mask = unionOf(state, cells);
      if (count(mask) !== k) continue;
      const rest = open.filter((cell) => !cells.includes(cell));
      const step = removing(state, rest.flatMap((cell) => digitsOf(mask).map((d): Removal => [cell, d])), cells);
      if (step) return step;
    }
  }
  return null;
};

const hiddenSet = (k: number) => (state: State): Step | null => {
  for (const unit of state.shape.units) {
    const open = allDigits(state).filter((d) => {
      const n = spots(state, unit, d).length;
      return n > 0 && n <= k;
    });
    for (const digits of choose(open, k)) {
      const cells = [...new Set(digits.flatMap((d) => spots(state, unit, d)))];
      if (cells.length !== k) continue;
      const keep = digits.reduce((mask, d) => mask | bit(d), 0);
      const step = removing(state, cells.flatMap((cell) => digitsOf(state.cand[cell] & ~keep).map((d): Removal => [cell, d])), cells);
      if (step) return step;
    }
  }
  return null;
};

/* Fish: k lines where a digit fits only in k crossing lines. A fin is an extra place, all in one box. */

const fish = (k: number, finned: boolean) => (state: State): Step | null => {
  const { rows, cols, boxOf } = state.shape;
  for (const [lines, across] of [[rows, cols], [cols, rows]]) {
    const acrossOf = (cell: number) => across.findIndex((line) => line.includes(cell));
    for (const digit of allDigits(state)) {
      const usable = lines.filter((line) => {
        const n = spots(state, line, digit).length;
        return n >= 2 && n <= (finned ? k + 2 : k);
      });
      for (const base of choose(usable, k)) {
        const at = base.flatMap((line) => spots(state, line, digit));
        const crossing = [...new Set(at.map(acrossOf))];
        if (finned ? crossing.length <= k || crossing.length > k + 2 : crossing.length !== k) continue;
        const inBase = new Set(base.flat());
        for (const cover of finned ? choose(crossing, k) : [crossing]) {
          const fins = at.filter((cell) => !cover.includes(acrossOf(cell)));
          if (finned && (fins.length === 0 || new Set(fins.map((cell) => boxOf[cell])).size !== 1)) continue;
          const targets = cover
            .flatMap((i) => across[i])
            .filter((cell) => !inBase.has(cell) && (!finned || boxOf[cell] === boxOf[fins[0]]));
          const step = removing(state, targets.map((cell) => [cell, digit]), [...at]);
          if (step) return step;
        }
      }
    }
  }
  return null;
};

/* Patterns of one digit */

/** The lines where a digit has exactly two places. */
const pairsIn = (state: State, lines: number[][], digit: number): [number, number][] =>
  lines.map((line) => spots(state, line, digit)).filter((at): at is [number, number] => at.length === 2);

function skyscraper(state: State): Step | null {
  const { rows, cols } = state.shape;
  for (const [lines, across] of [[rows, cols], [cols, rows]]) {
    for (const digit of allDigits(state)) {
      for (const [one, two] of choose(pairsIn(state, lines, digit), 2)) {
        for (const i of [0, 1]) {
          for (const j of [0, 1]) {
            if (!across.some((line) => line.includes(one[i]) && line.includes(two[j]))) continue;
            const ends = [one[1 - i], two[1 - j]];
            const step = removing(state, seenByAll(state, ends, digit), [...one, ...two]);
            if (step) return step;
          }
        }
      }
    }
  }
  return null;
}

function twoStringKite(state: State): Step | null {
  const { rows, cols, boxOf } = state.shape;
  for (const digit of allDigits(state)) {
    for (const row of pairsIn(state, rows, digit)) {
      for (const col of pairsIn(state, cols, digit)) {
        if (new Set([...row, ...col]).size < 4) continue;
        for (const i of [0, 1]) {
          for (const j of [0, 1]) {
            if (boxOf[row[i]] !== boxOf[col[j]]) continue;
            const step = removing(state, seenByAll(state, [row[1 - i], col[1 - j]], digit), [...row, ...col]);
            if (step) return step;
          }
        }
      }
    }
  }
  return null;
}

/** A box holds a digit only in one row and one column; a pair elsewhere then decides a cell. */
function emptyRectangle(state: State): Step | null {
  const { size, boxes, rows, cols } = state.shape;
  for (const digit of allDigits(state)) {
    for (const box of boxes) {
      const at = spots(state, box, digit);
      if (at.length < 2) continue;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!at.every((cell) => rowOf(state, cell) === r || colOf(state, cell) === c)) continue;
          if (at.every((cell) => rowOf(state, cell) === r) || at.every((cell) => colOf(state, cell) === c)) continue;
          for (const pair of pairsIn(state, cols, digit)) {
            for (const i of [0, 1]) {
              const [near, far] = [pair[i], pair[1 - i]];
              if (rowOf(state, near) !== r || box.includes(near) || box.includes(far)) continue;
              const target = rows[rowOf(state, far)][c];
              const step = box.includes(target) ? null : removing(state, [[target, digit]], [...at, ...pair]);
              if (step) return step;
            }
          }
          for (const pair of pairsIn(state, rows, digit)) {
            for (const i of [0, 1]) {
              const [near, far] = [pair[i], pair[1 - i]];
              if (colOf(state, near) !== c || box.includes(near) || box.includes(far)) continue;
              const target = cols[colOf(state, far)][r];
              const step = box.includes(target) ? null : removing(state, [[target, digit]], [...at, ...pair]);
              if (step) return step;
            }
          }
        }
      }
    }
  }
  return null;
}

/** Two colors through the chain of pairs of one digit: one of the two colors is the true one. */
function simpleColoring(state: State): Step | null {
  for (const digit of allDigits(state)) {
    const links = new Map<number, number[]>();
    for (const [a, b] of pairsIn(state, state.shape.units, digit)) {
      links.set(a, [...(links.get(a) ?? []), b]);
      links.set(b, [...(links.get(b) ?? []), a]);
    }
    const done = new Set<number>();
    for (const start of links.keys()) {
      if (done.has(start)) continue;
      const colors: [number[], number[]] = [[], []];
      const queue: [number, 0 | 1][] = [[start, 0]];
      done.add(start);
      for (const [cell, color] of queue) {
        colors[color].push(cell);
        for (const next of links.get(cell)!) {
          if (done.has(next)) continue;
          done.add(next);
          queue.push([next, color === 0 ? 1 : 0]);
        }
      }
      const chain = [...colors[0], ...colors[1]];
      if (chain.length < 3) continue;
      // Two cells of one color that see each other: that color is false.
      for (const color of colors) {
        if (color.some((a) => color.some((b) => sees(state, a, b)))) {
          return removing(state, color.map((cell) => [cell, digit]), chain);
        }
      }
      // A cell that sees both colors cannot hold the digit.
      const targets = state.cand.flatMap((_, cell): Removal[] =>
        !chain.includes(cell) && colors.every((color) => color.some((other) => sees(state, cell, other))) ? [[cell, digit]] : [],
      );
      const step = removing(state, targets, chain);
      if (step) return step;
    }
  }
  return null;
}

/* Wings */

const cellsWith = ({ cand }: State, size: number): number[] => cand.flatMap((mask, cell) => (count(mask) === size ? [cell] : []));

function xyWing(state: State): Step | null {
  const pairs = cellsWith(state, 2);
  for (const pivot of pairs) {
    for (const [a, b] of choose(pairs.filter((cell) => sees(state, pivot, cell)), 2)) {
      const [p, x, y] = [state.cand[pivot], state.cand[a], state.cand[b]];
      const z = x & y;
      if (count(z) !== 1 || p & z || count(p | x | y) !== 3 || count(p & x) !== 1 || count(p & y) !== 1 || x === y) continue;
      const step = removing(state, seenByAll(state, [a, b], digitsOf(z)[0]), [pivot, a, b]);
      if (step) return step;
    }
  }
  return null;
}

function xyzWing(state: State): Step | null {
  const pairs = cellsWith(state, 2);
  for (const pivot of cellsWith(state, 3)) {
    const p = state.cand[pivot];
    for (const [a, b] of choose(pairs.filter((cell) => sees(state, pivot, cell) && (state.cand[cell] & ~p) === 0), 2)) {
      const z = state.cand[a] & state.cand[b];
      if (count(z) !== 1 || (state.cand[a] | state.cand[b]) !== p) continue;
      const step = removing(state, seenByAll(state, [pivot, a, b], digitsOf(z)[0]), [pivot, a, b]);
      if (step) return step;
    }
  }
  return null;
}

/** Two cells with the same two digits, joined by a pair of one of them. */
function wWing(state: State): Step | null {
  for (const [a, b] of choose(cellsWith(state, 2), 2)) {
    if (state.cand[a] !== state.cand[b] || sees(state, a, b)) continue;
    for (const link of digitsOf(state.cand[a])) {
      const other = digitsOf(state.cand[a] & ~bit(link))[0];
      for (const [p, q] of pairsIn(state, state.shape.units, link)) {
        if ([p, q].includes(a) || [p, q].includes(b)) continue;
        if (!(sees(state, p, a) && sees(state, q, b)) && !(sees(state, q, a) && sees(state, p, b))) continue;
        const step = removing(state, seenByAll(state, [a, b], other), [a, b, p, q]);
        if (step) return step;
      }
    }
  }
  return null;
}

/** The uniqueness patterns hold only where no rule tells two places of a digit apart. */
const swappable = ({ shape }: State): boolean =>
  // Under fog only part of the rules is in sight, and that part alone may have more answers.
  !shape.antiKnight && !shape.antiKing && !shape.fog && shape.diagonals.length + shape.cages.length + shape.thermos.length + shape.clues.length === 0;

/* Uniqueness: a real puzzle has one answer, so four cells may never be left free to swap two digits. */

function uniqueRectangle(state: State): Step | null {
  if (!swappable(state)) return null;
  const { rows, cols, boxOf, units } = state.shape;
  for (const [r1, r2] of choose(rows, 2)) {
    for (const [c1, c2] of choose(cols.map((_, c) => c), 2)) {
      const cells = [r1[c1], r1[c2], r2[c1], r2[c2]];
      const [a, b, c, d] = cells.map((cell) => boxOf[cell]);
      // Two boxes, each with two corners side by side: then swapping the two digits would change nothing else.
      if (!((a === b && c === d && a !== c) || (a === c && b === d && a !== b)) || cells.some((cell) => !state.cand[cell])) continue;
      for (const [x, y] of choose(allDigits(state), 2)) {
        const pair = bit(x) | bit(y);
        if (cells.some((cell) => (state.cand[cell] & pair) !== pair)) continue;
        const floor = cells.filter((cell) => state.cand[cell] === pair);
        const roof = cells.filter((cell) => state.cand[cell] !== pair);
        // Type 1: the fourth corner cannot be one of the two.
        if (roof.length === 1) return removing(state, [[roof[0], x], [roof[0], y]], cells);
        if (roof.length !== 2) continue;
        const extra = state.cand[roof[0]] & ~pair;
        // Type 2: both other corners hold the same third digit, so one of them is it.
        if (count(extra) === 1 && state.cand[roof[1]] === (pair | extra)) {
          const step = removing(state, seenByAll(state, roof, digitsOf(extra)[0]), cells);
          if (step) return step;
        }
        // Type 4: one of the two digits is locked in the other corners, so the other one leaves them.
        for (const unit of units.filter((u) => roof.every((cell) => u.includes(cell)) && !floor.some((cell) => u.includes(cell)))) {
          for (const [locked, gone] of [[x, y], [y, x]]) {
            if (spots(state, unit, locked).length !== 2) continue;
            const step = removing(state, roof.map((cell) => [cell, gone]), cells);
            if (step) return step;
          }
        }
      }
    }
  }
  return null;
}

/** All open cells have two digits but one: that one takes the digit it has three times. */
function bugPlusOne(state: State): Step | null {
  if (!swappable(state)) return null;
  const open = state.cand.flatMap((mask, cell) => (mask ? [cell] : []));
  const odd = open.filter((cell) => count(state.cand[cell]) !== 2);
  if (odd.length !== 1 || count(state.cand[odd[0]]) !== 3) return null;
  const cell = odd[0];
  const digit = digitsOf(state.cand[cell]).find((d) =>
    state.shape.units.filter((unit) => unit.includes(cell)).every((unit) => spots(state, unit, d).length === 3),
  );
  return digit ? placing(cell, digit, open) : null;
}

/* Chains */

/** A chain of cells with two digits each: one of its two ends holds the digit they share. */
function xyChain(state: State): Step | null {
  const pairs = cellsWith(state, 2);
  for (const start of pairs) {
    for (const z of digitsOf(state.cand[start])) {
      const queue = [{ cell: start, out: digitsOf(state.cand[start] & ~bit(z))[0], path: [start] }];
      const seen = new Set<string>();
      for (const { cell, out, path } of queue) {
        for (const next of pairs) {
          if (path.includes(next) || !sees(state, cell, next) || !has(state, next, out)) continue;
          const then = digitsOf(state.cand[next] & ~bit(out))[0];
          if (then === z) {
            const step = removing(state, seenByAll(state, [start, next], z), [...path, next]);
            if (step) return step;
          }
          if (seen.has(`${next}:${then}`)) continue;
          seen.add(`${next}:${then}`);
          queue.push({ cell: next, out: then, path: [...path, next] });
        }
      }
    }
  }
  return null;
}

/**
 * Alternating chain: "if this is false, that is true, so that other one is false, ...". One end of the chain is true,
 * so whatever cannot live beside either end leaves.
 */
function alternatingChain(state: State): Step | null {
  const nodes = state.cand.flatMap((mask, cell) => digitsOf(mask).map((digit): Node => [cell, digit]));
  const key = ([cell, digit]: Node): number => cell * 10 + digit;
  const weak = ([a, x]: Node, [b, y]: Node): boolean => (a === b ? x !== y : x === y && sees(state, a, b));
  const strong = new Map<number, Node[]>();
  const link = (a: Node, b: Node) => strong.set(key(a), [...(strong.get(key(a)) ?? []), b]);
  for (const cell of cellsWith(state, 2)) {
    const [x, y] = digitsOf(state.cand[cell]);
    link([cell, x], [cell, y]);
    link([cell, y], [cell, x]);
  }
  for (const digit of allDigits(state)) {
    for (const [a, b] of pairsIn(state, state.shape.units, digit)) {
      link([a, digit], [b, digit]);
      link([b, digit], [a, digit]);
    }
  }
  for (const start of nodes) {
    // Breadth first, so the shortest chain comes first. `path` ends on a node that is false.
    const queue: Node[][] = [[start]];
    const seenTrue = new Set<number>();
    const seenFalse = new Set<number>([key(start)]);
    for (const path of queue) {
      for (const on of strong.get(key(path[path.length - 1])) ?? []) {
        if (seenTrue.has(key(on))) continue;
        seenTrue.add(key(on));
        if (key(on) !== key(start)) {
          const remove = nodes.filter((node) => weak(node, start) && weak(node, on));
          const step = removing(state, remove, [...new Set([...path, on].map(([cell]) => cell))]);
          if (step) return step;
        }
        for (const off of nodes) {
          if (!weak(on, off) || seenFalse.has(key(off))) continue;
          seenFalse.add(key(off));
          queue.push([...path, on, off]);
        }
      }
    }
  }
  return null;
}

/** Two almost locked sets that share a digit only one of them can have: their other shared digit is in one of them. */
function alsXz(state: State): Step | null {
  const sets: { cells: number[]; mask: number }[] = [];
  const seen = new Set<string>();
  for (const unit of state.shape.units) {
    const open = unit.filter((cell) => state.cand[cell]);
    for (let k = 1; k <= Math.min(4, open.length - 1); k++) {
      for (const cells of choose(open, k)) {
        const mask = unionOf(state, cells);
        if (count(mask) !== k + 1 || seen.has(cells.join())) continue;
        seen.add(cells.join());
        sets.push({ cells, mask });
      }
    }
  }
  const holding = (cells: number[], digit: number) => cells.filter((cell) => has(state, cell, digit));
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++) {
      const [a, b] = [sets[i], sets[j]];
      const shared = a.mask & b.mask;
      if (count(shared) < 2 || a.cells.some((cell) => b.cells.includes(cell))) continue;
      for (const x of digitsOf(shared)) {
        const right = holding(b.cells, x);
        if (!holding(a.cells, x).every((cell) => right.every((other) => sees(state, cell, other)))) continue;
        for (const z of digitsOf(shared & ~bit(x))) {
          const ends = [...holding(a.cells, z), ...holding(b.cells, z)];
          const remove = seenByAll(state, ends, z).filter(([cell]) => !a.cells.includes(cell) && !b.cells.includes(cell));
          const step = removing(state, remove, [...a.cells, ...b.cells]);
          if (step) return step;
        }
      }
    }
  }
  return null;
}

const technique = (id: string, name: string, cost: number, find: Technique["find"]): Technique => ({ id, name, cost, find });

/** Lightest first: a step always uses the first one that works. */
export const TECHNIQUES: readonly Technique[] = [
  technique("fullHouse", "Full house", 1, fullHouse),
  technique("hiddenSingle", "Hidden single", 2, hiddenSingle),
  technique("nakedSingle", "Naked single", 3, nakedSingle),
  technique("cageSingle", "Cage single", 3, cageSingle),
  technique("thermoOrder", "Thermometer order", 4, thermoOrder),
  technique("parity", "Odd or even", 4, clue("parity")),
  technique("dot", "Dots", 4, clue("dot")),
  technique("sign", "X and V", 4, clue("sign")),
  technique("whisper", "Whisper line", 4, clue("whisper")),
  technique("renban", "Renban line", 4, clue("renban")),
  technique("palindrome", "Palindrome", 4, clue("palindrome")),
  technique("arrow", "Arrow sum", 4, clue("arrow")),
  technique("nonConsecutive", "Non-consecutive", 4, clue("nonConsecutive")),
  technique("compare", "Greater or less", 4, clue("compare")),
  technique("clone", "Clone", 4, clue("clone")),
  technique("between", "Between line", 4, clue("between")),
  technique("zipper", "Zipper line", 4, clue("zipper")),
  technique("entropic", "Entropic line", 4, clue("entropic")),
  technique("modular", "Modular line", 4, clue("modular")),
  technique("cageSums", "Cage sums", 4, cageSums),
  technique("regionSum", "Region sum line", 5, clue("regionSum")),
  technique("fortyFive", "Rule of 45", 5, fortyFive),
  technique("sandwich", "Sandwich clue", 5, clue("sandwich")),
  technique("skyscraperClue", "Skyscraper clue", 5, clue("skyscraper")),
  technique("littleKiller", "Little killer", 5, clue("littleKiller")),
  technique("pointing", "Pointing", 6, pointing),
  technique("claiming", "Claiming", 7, claiming),
  technique("nakedPair", "Naked pair", 8, nakedSet(2)),
  technique("hiddenPair", "Hidden pair", 10, hiddenSet(2)),
  technique("nakedTriple", "Naked triple", 12, nakedSet(3)),
  technique("hiddenTriple", "Hidden triple", 15, hiddenSet(3)),
  technique("nakedQuad", "Naked quad", 17, nakedSet(4)),
  technique("hiddenQuad", "Hidden quad", 20, hiddenSet(4)),
  technique("xWing", "X-Wing", 22, fish(2, false)),
  technique("skyscraper", "Skyscraper", 23, skyscraper),
  technique("twoStringKite", "2-String Kite", 24, twoStringKite),
  technique("emptyRectangle", "Empty rectangle", 26, emptyRectangle),
  technique("swordfish", "Swordfish", 28, fish(3, false)),
  technique("uniqueRectangle", "Unique rectangle", 28, uniqueRectangle),
  technique("bugPlusOne", "BUG+1", 29, bugPlusOne),
  technique("xyWing", "XY-Wing", 30, xyWing),
  technique("xyzWing", "XYZ-Wing", 32, xyzWing),
  technique("wWing", "W-Wing", 32, wWing),
  technique("simpleColoring", "Simple coloring", 33, simpleColoring),
  technique("finnedXWing", "Finned X-Wing", 34, fish(2, true)),
  technique("jellyfish", "Jellyfish", 36, fish(4, false)),
  technique("finnedSwordfish", "Finned Swordfish", 40, fish(3, true)),
  technique("finnedJellyfish", "Finned Jellyfish", 44, fish(4, true)),
  technique("xyChain", "XY-Chain", 46, xyChain),
  technique("alternatingChain", "Alternating chain", 54, alternatingChain),
  technique("alsXz", "ALS-XZ", 60, alsXz),
];
