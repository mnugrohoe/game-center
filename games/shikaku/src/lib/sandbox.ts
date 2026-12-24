/** The sandbox of this game: its params, presets, generator, and bot report. */
import type { SandboxDef } from "@game-center/ui/sandbox";
import { SHIKAKU_TIERS } from "./difficulty";
import { findSolutions, rateShikaku, type ShikakuLevelPuzzle } from "./reason";
import { makePuzzle } from "./tiles";

type Def = Omit<SandboxDef<ShikakuLevelPuzzle, unknown, unknown>, "game">;

export const params: Def["params"] = [
  { key: "width", label: "Width", value: 7, min: 4, max: 10 },
  { key: "height", label: "Height", value: 7, min: 4, max: 12 },
];

export const make: Def["make"] = ({ width, height }, rng) => {
  const made = makePuzzle(width, height, rng);
  return made && { puzzle: made.puzzle, rules: {} };
};

export const effort: Def["effort"] = (puzzle) => rateShikaku(puzzle)?.effort ?? null;

export const report: Def["report"] = (puzzle) => {
  const rating = rateShikaku(puzzle);
  const solutions = findSolutions(puzzle, [], 2).length;
  return [
    ["Numbers", puzzle.clues.length],
    ["Solutions", solutions > 1 ? "2 or more" : solutions],
    ...(rating
      ? ([
          ["Estimated time", `${rating.par} s`],
          ["Effort", rating.effort],
          ["Only one fits", rating.steps.single],
          ["Only one reaches", rating.steps.reach],
          ["Always covered", rating.steps.shared],
          ["No room", rating.steps.noRoom],
          ["What if", rating.steps.whatIf],
        ] as [string, string | number][])
      : []),
  ];
};

export const presets = [
  { width: 4, height: 4 },
  { width: 5, height: 5 },
  { width: 6, height: 6 },
  { width: 7, height: 7 },
  { width: 8, height: 8 },
  { width: 8, height: 10 },
  { width: 9, height: 11 },
  { width: 10, height: 10 },
  { width: 10, height: 12 },
].map((values, i) => ({ name: SHIKAKU_TIERS[i].name, icon: SHIKAKU_TIERS[i].icon, values }));
