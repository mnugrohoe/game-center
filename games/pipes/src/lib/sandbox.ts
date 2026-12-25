/** The sandbox of this game: its params, presets, generator, and bot report. */
import type { SandboxDef } from "@game-center/ui/sandbox";
import { makeBoard } from "./boards";
import type { PipesPuzzle } from "./pipes";
import { ratePipes } from "./reason";

type Def = Omit<SandboxDef<PipesPuzzle, unknown, unknown>, "game">;

/** At most 7 across, so that a cell stays about 46 px on a phone. */
export const params: Def["params"] = [
  { key: "width", label: "Width", value: 5, min: 4, max: 7 },
  { key: "height", label: "Height", value: 5, min: 4, max: 9 },
  { key: "wrap", label: "Portals on the edge", value: 0, min: 0, max: 1, toggle: true },
  { key: "bridges", label: "Bridges", value: 0, min: 0, max: 6 },
  { key: "bends", label: "Bent bridges", value: 0, min: 0, max: 1, toggle: true, when: (values) => values.bridges > 0 },
];

export const make: Def["make"] = ({ width, height, wrap, bridges, bends }, rng) => {
  const puzzle = makeBoard(width, height, rng, { wrap: wrap === 1, bridges, bends: bends === 1 });
  return puzzle && { puzzle, rules: {} };
};

export const effort: Def["effort"] = (puzzle) => ratePipes(puzzle)?.effort ?? null;

export const report: Def["report"] = (puzzle) => {
  const rating = ratePipes(puzzle);
  return rating
    ? [
        ["Estimated time", `${rating.par} s`],
        ["Effort", rating.effort],
        ["Border", rating.steps.border],
        ["Beside", rating.steps.beside],
        ["Dead ends", rating.steps.ends],
        ["No loops", rating.steps.loop],
        ["Cut off", rating.steps.cut],
      ]
    : [];
};

export const presets = [
  { name: "Drip", icon: "Droplets", values: { width: 4, height: 4 } },
  { name: "Stream", icon: "Waves", values: { width: 5, height: 5 } },
  { name: "Brook", icon: "TreePine", values: { width: 6, height: 6 } },
  { name: "River", icon: "Mountain", values: { width: 7, height: 8 } },
];
