/**
 * Solves Shikaku the way a person does, one justified step at a time.
 * Used for hints, for checking a board, for making levels, and as the bot that rates them.
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Clue {
  x: number;
  y: number;
  area: number;
}

export interface ShikakuLevelPuzzle {
  width: number;
  height: number;
  clues: Clue[];
}

/**
 * single: a number fits in one rectangle only. reach: one number only can reach a cell. shared: every rectangle of a
 * number covers the same cells, so others stay out. noRoom: a rectangle here would leave a number or a cell without
 * room. whatIf: the same, some steps later. free: several solutions are left and any of them is right.
 */
export type Reason = "single" | "reach" | "shared" | "noRoom" | "whatIf" | "free";

/** Mental effort of one step, and the seconds it takes a normal player. Bot estimates. */
const COST: Record<Reason, { effort: number; seconds: number }> = {
  single: { effort: 1, seconds: 3 },
  reach: { effort: 2, seconds: 5 },
  shared: { effort: 4, seconds: 9 },
  noRoom: { effort: 6, seconds: 14 },
  whatIf: { effort: 12, seconds: 25 },
  free: { effort: 12, seconds: 25 },
};
const WEIGHT: Reason[] = ["single", "reach", "shared", "noRoom", "whatIf", "free"];

export const boxKey = ({ x, y, w, h }: Box): string => `${x}-${y}-${w}-${h}`;
export const covers = (box: Box, x: number, y: number): boolean =>
  x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;
export const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** The number a rectangle belongs to, or -1 when it breaks a rule: it needs exactly one number, equal to its size. */
export function clueOf({ clues }: ShikakuLevelPuzzle, box: Box): number {
  const inside = clues.flatMap((clue, i) => (covers(box, clue.x, clue.y) ? [i] : []));
  return inside.length === 1 && clues[inside[0]].area === box.w * box.h ? inside[0] : -1;
}

/** A rectangle one number could take, with the cells it covers. */
interface Option {
  clue: number;
  box: Box;
  cells: number[];
}

function optionsOf(puzzle: ShikakuLevelPuzzle): Option[][] {
  const { width, height, clues } = puzzle;
  return clues.map(({ x: cx, y: cy, area }, clue) => {
    const options: Option[] = [];
    for (let w = 1; w <= area; w++) {
      const h = area / w;
      if (!Number.isInteger(h) || w > width || h > height) continue;
      for (let y = Math.max(0, cy - h + 1); y <= Math.min(cy, height - h); y++) {
        for (let x = Math.max(0, cx - w + 1); x <= Math.min(cx, width - w); x++) {
          const box = { x, y, w, h };
          if (clueOf(puzzle, box) !== clue) continue;
          const cells = Array.from({ length: area }, (_, i) => (y + Math.floor(i / w)) * width + x + (i % w));
          options.push({ clue, box, cells });
        }
      }
    }
    return options;
  });
}

// ── What is still possible ───────────────────────────────────────────────────

interface State {
  size: number;
  options: Option[][];
  placed: boolean[];
}

const startState = (puzzle: ShikakuLevelPuzzle): State => ({
  size: puzzle.width * puzzle.height,
  options: optionsOf(puzzle),
  placed: puzzle.clues.map(() => false),
});

function coverage({ size, options }: State): Option[][] {
  const cover: Option[][] = Array.from({ length: size }, () => []);
  for (const list of options) for (const option of list) for (const cell of option.cells) cover[cell].push(option);
  return cover;
}

const isStuck = (state: State): boolean =>
  state.options.some((list) => list.length === 0) || coverage(state).some((list) => list.length === 0);

/** Removes rectangles of other numbers that touch these cells. */
function closeCells(state: State, clue: number, cells: ReadonlySet<number>): boolean {
  let changed = false;
  state.options.forEach((list, i) => {
    if (i === clue) return;
    const kept = list.filter((option) => !option.cells.some((cell) => cells.has(cell)));
    changed ||= kept.length < list.length;
    state.options[i] = kept;
  });
  return changed;
}

function fix(state: State, option: Option): void {
  state.options[option.clue] = [option];
  state.placed[option.clue] = true;
  closeCells(state, option.clue, new Set(option.cells));
}

const tried = (state: State, option: Option): State => {
  const next = { size: state.size, options: state.options.slice(), placed: state.placed.slice() };
  fix(next, option);
  return next;
};

// ── The ways of thinking, light to heavy. Each does one step or says it cannot. ──

interface Thought {
  reason: Reason;
  /** Set when the step is a rectangle for the board. */
  option?: Option;
  /** The place that explains the step. */
  because: Box;
  /** Which earlier removals this step rests on. */
  rests: (removed: Option) => boolean;
}

const cellBox = (x: number, y: number): Box => ({ x, y, w: 1, h: 1 });
const numberBox = (puzzle: ShikakuLevelPuzzle, i: number): Box => cellBox(puzzle.clues[i].x, puzzle.clues[i].y);

type Way = (puzzle: ShikakuLevelPuzzle, state: State) => Thought | null;

const single: Way = (puzzle, state) => {
  const i = state.options.findIndex((list, at) => !state.placed[at] && list.length === 1);
  if (i < 0) return null;
  const [option] = state.options[i];
  fix(state, option);
  return { reason: "single", option, because: numberBox(puzzle, i), rests: (gone) => gone.clue === i };
};

const reach: Way = (puzzle, state) => {
  const cover = coverage(state);
  for (let cell = 0; cell < cover.length; cell++) {
    const clue = cover[cell][0]?.clue;
    if (clue === undefined || cover[cell].some((option) => option.clue !== clue)) continue;
    const kept = state.options[clue].filter((option) => option.cells.includes(cell));
    if (kept.length === state.options[clue].length) continue;
    state.options[clue] = kept;
    const because = cellBox(cell % puzzle.width, Math.floor(cell / puzzle.width));
    return { reason: "reach", because, rests: (gone) => gone.cells.includes(cell) };
  }
  return null;
};

const shared: Way = (puzzle, state) => {
  for (let i = 0; i < state.options.length; i++) {
    const [first, ...rest] = state.options[i];
    if (state.placed[i] || rest.length === 0) continue;
    const common = new Set(first.cells.filter((cell) => rest.every((option) => option.cells.includes(cell))));
    if (common.size > 0 && closeCells(state, i, common)) return { reason: "shared", because: numberBox(puzzle, i), rests: (gone) => gone.clue === i };
  }
  return null;
};

const without = (state: State, option: Option): void => {
  state.options[option.clue] = state.options[option.clue].filter((other) => other !== option);
};

const noRoom: Way = (puzzle, state) => {
  for (let i = 0; i < state.options.length; i++) {
    if (state.placed[i]) continue;
    const option = state.options[i].find((one) => isStuck(tried(state, one)));
    if (!option) continue;
    // The number or the cell that would be left without room.
    const trial = tried(state, option);
    const number = trial.options.findIndex((list) => list.length === 0);
    const cell = coverage(trial).findIndex((list) => list.length === 0);
    without(state, option);
    const rests = (gone: Option) => (number < 0 ? gone.cells.includes(cell) : gone.clue === number);
    return { reason: "noRoom", because: numberBox(puzzle, i), rests };
  }
  return null;
};

const whatIf: Way = (puzzle, state) => {
  for (let i = 0; i < state.options.length; i++) {
    if (state.placed[i]) continue;
    for (const option of state.options[i]) {
      const trial = tried(state, option);
      while (!isStuck(trial) && [single, reach, shared].some((way) => way(puzzle, trial)));
      if (!isStuck(trial)) continue;
      without(state, option);
      // A chain of steps can rest on anything before it.
      return { reason: "whatIf", because: numberBox(puzzle, i), rests: () => true };
    }
  }
  return null;
};

const WAYS = [single, reach, shared, noRoom, whatIf];

/** The easiest step that works. */
function think(puzzle: ShikakuLevelPuzzle, state: State, ways: Way[] = WAYS): Thought | null {
  for (const way of ways) {
    const thought = way(puzzle, state);
    if (thought) return thought;
  }
  return null;
}

// ── Solutions, hints, and rating ─────────────────────────────────────────────

/** Up to `max` solutions that keep every rectangle in `fixed`, each as one rectangle per number. */
export function findSolutions(puzzle: ShikakuLevelPuzzle, fixed: Box[], max: number): Box[][] {
  const state = startState(puzzle);
  for (const box of fixed) {
    const option = state.options[clueOf(puzzle, box)]?.find((one) => boxKey(one.box) === boxKey(box));
    if (!option) return [];
    fix(state, option);
  }
  const cover = coverage(state);
  const used = new Set<number>();
  const chosen: Box[] = [];
  const found: Box[][] = [];
  const fits = (option: Option): boolean => !chosen[option.clue] && !option.cells.some((cell) => used.has(cell));
  const search = (): void => {
    // Go on with the free cell that has the fewest rectangles left.
    let best: Option[] | null = null;
    for (let cell = 0; cell < state.size && (best === null || best.length > 1); cell++) {
      if (used.has(cell)) continue;
      const open = cover[cell].filter(fits);
      if (best === null || open.length < best.length) best = open;
    }
    if (best === null) {
      if (Object.keys(chosen).length === puzzle.clues.length) found.push([...chosen]);
      return;
    }
    for (const option of best) {
      if (found.length >= max) return;
      chosen[option.clue] = option.box;
      for (const cell of option.cells) used.add(cell);
      search();
      delete chosen[option.clue];
      for (const cell of option.cells) used.delete(cell);
    }
  };
  search();
  return found;
}

export interface Step {
  box: Box;
  /** The heaviest thinking on the way to it. */
  reason: Reason;
  /** The number or the cell that explains it. */
  because: Box;
}

/** The heaviest of the steps that really led to the rectangle of this number; others are about other places. */
function explain(puzzle: ShikakuLevelPuzzle, clue: number, done: { thought: Thought; removed: Option[] }[]): Omit<Step, "box"> {
  const needed = [(gone: Option) => gone.clue === clue];
  let heaviest: Thought | null = null;
  for (const { thought, removed } of [...done].reverse()) {
    if (!removed.some((gone) => needed.some((rests) => rests(gone)))) continue;
    needed.push(thought.rests);
    if (!heaviest || WEIGHT.indexOf(thought.reason) > WEIGHT.indexOf(heaviest.reason)) heaviest = thought;
  }
  return { reason: heaviest?.reason ?? "single", because: heaviest?.because ?? numberBox(puzzle, clue) };
}

/** The next rectangle the bot can be sure of, on a board that keeps `fixed` and can still be finished. */
export function nextStep(puzzle: ShikakuLevelPuzzle, fixed: Box[]): Step | null {
  const state = startState(puzzle);
  const onBoard = new Set(fixed.map(boxKey));
  for (const list of [...state.options]) {
    const option = list.find((one) => onBoard.has(boxKey(one.box)));
    if (option) fix(state, option);
  }
  const done: { thought: Thought; removed: Option[] }[] = [];
  // A number whose rectangle is known, but not yet on the board.
  const known = () => state.options.find((list, i) => !state.placed[i] && list.length === 1)?.[0];
  for (;;) {
    const option = known();
    if (option) return { box: option.box, ...explain(puzzle, option.clue, done) };
    const before = state.options.flat();
    const thought = think(puzzle, state);
    if (!thought) break;
    const after = new Set(state.options.flat());
    done.push({ thought, removed: before.filter((one) => !after.has(one)) });
  }
  // Several solutions are left: take a rectangle of one of them.
  const [solution] = findSolutions(puzzle, fixed, 1);
  const box = solution?.find((one) => !onBoard.has(boxKey(one)));
  return box ? { box, reason: "free", because: numberBox(puzzle, clueOf(puzzle, box)) } : null;
}

export interface Rating {
  effort: number;
  /** Estimated solving time in seconds. */
  par: number;
  /** How many steps need each way of thinking. */
  steps: Record<Reason, number>;
}

/**
 * Null when the bot cannot finish: several solutions, or none. A puzzle it finishes has exactly one.
 * Without `trials` it never asks "what if", which is much faster and enough to make levels.
 */
export function rateShikaku(puzzle: ShikakuLevelPuzzle, trials = true): Rating | null {
  const ways = trials ? WAYS : WAYS.filter((way) => way !== whatIf);
  const state = startState(puzzle);
  const steps: Record<Reason, number> = { single: 0, reach: 0, shared: 0, noRoom: 0, whatIf: 0, free: 0 };
  let effort = 0;
  let seconds = 5;
  for (let thought = think(puzzle, state, ways); thought; thought = think(puzzle, state, ways)) {
    // With fewer numbers that are ready, the next rectangle takes longer to find.
    const ready = state.options.filter((list, i) => !state.placed[i] && list.length === 1).length;
    const search = 1 + 1 / (1 + ready);
    effort += COST[thought.reason].effort * search;
    seconds += COST[thought.reason].seconds * search;
    steps[thought.reason]++;
  }
  if (!state.placed.every(Boolean) || isStuck(state)) return null;
  return { effort: Math.round(effort * 10) / 10, par: Math.round(seconds), steps };
}
