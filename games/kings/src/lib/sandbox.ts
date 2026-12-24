/** The sandbox of this game: its params, presets, generator, and bot report. */
import type { SandboxDef } from "@game-center/ui/sandbox";
import { KINGS_TIERS } from "./difficulty";
import { emptyMarks, findSolutions, rateKings, type KingsLevelPuzzle } from "./reason";
import { makeRegions } from "./regions";

type Def = Omit<SandboxDef<KingsLevelPuzzle, unknown, unknown>, "game">;

/** At most 8: the board has eight region colors. */
export const params: Def["params"] = [
  { key: "size", label: "Board size", value: 6, min: 4, max: 8 },
  { key: "noWhatIf", label: "Without what if", value: 1, min: 0, max: 1, toggle: true },
];

export const make: Def["make"] = ({ size, noWhatIf }, rng) => {
  const puzzle = makeRegions(size, rng);
  const rating = puzzle && rateKings(puzzle);
  return puzzle && rating && !(noWhatIf && rating.steps.whatIf + rating.steps.free > 0) ? { puzzle, rules: {} } : null;
};

export const effort: Def["effort"] = (puzzle) => rateKings(puzzle)?.effort ?? null;

export const report: Def["report"] = (puzzle) => {
  const rating = rateKings(puzzle);
  const solutions = findSolutions(puzzle, emptyMarks(puzzle.size), 2).length;
  return [
    ["Solutions", solutions > 1 ? "2 or more" : solutions],
    ...(rating
      ? ([
          ["Estimated time", `${rating.par} s`],
          ["Effort", rating.effort],
          ["One cell left", rating.steps.single],
          ["Region in a line", rating.steps.line],
          ["No room", rating.steps.noRoom],
          ["Two in two lines", rating.steps.lines],
          ["What if", rating.steps.whatIf],
        ] as [string, string | number][])
      : []),
  ];
};

export const presets = [
  { size: 4 },
  { size: 5 },
  { size: 6 },
  { size: 7 },
  { size: 8 },
].map((values, i) => ({ name: KINGS_TIERS[i].name, icon: KINGS_TIERS[i].icon, values }));
