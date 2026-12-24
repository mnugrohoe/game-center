/** The sandbox of this game: its params, presets, generator, and bot report. */
import type { SandboxDef } from "@game-center/ui/sandbox";
import { makeBoard } from "./boards";
import { rateTrail, type TrailLevelPuzzle } from "./reason";

type Def = Omit<SandboxDef<TrailLevelPuzzle, unknown, unknown>, "game">;

/** At most 8, so that a cell stays about 41 px on a phone. */
export const params: Def["params"] = [
  { key: "size", label: "Board size", value: 6, min: 4, max: 8 },
  { key: "numbers", label: "Numbers on the way", value: 1, min: 0, max: 1, toggle: true },
  { key: "walls", label: "Walls", value: 1, min: 0, max: 1, toggle: true },
];

export const make: Def["make"] = ({ size, numbers, walls }, rng) => {
  if (!numbers && !walls) return null; // two numbers on an open board leave many lines
  const puzzle = makeBoard(size, size, numbers && walls ? "both" : numbers ? "numbers" : "walls", rng);
  return puzzle && { puzzle, rules: {} };
};

export const effort: Def["effort"] = (puzzle) => rateTrail(puzzle)?.effort ?? null;

export const report: Def["report"] = (puzzle) => {
  const rating = rateTrail(puzzle);
  return [
    ["Numbers", puzzle.numbers.length],
    ["Walls", puzzle.walls.length],
    ...(rating
      ? ([
          ["Estimated time", `${rating.par} s`],
          ["Effort", rating.effort],
          ["Two ways", rating.steps.two],
          ["No loops", rating.steps.loop],
          ["In order", rating.steps.order],
        ] as [string, string | number][])
      : []),
  ];
};

export const presets = [
  { name: "Stroll", icon: "Footprints", values: { size: 4 } },
  { name: "Path", icon: "Route", values: { size: 5 } },
  { name: "Walk", icon: "Signpost", values: { size: 6 } },
  { name: "Hike", icon: "Tent", values: { size: 7 } },
  { name: "Trek", icon: "Compass", values: { size: 8 } },
];
