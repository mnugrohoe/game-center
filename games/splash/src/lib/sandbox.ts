/** The sandbox of this game: its params, presets, generator, and bot report. */
import type { SandboxDef } from "@game-center/ui/sandbox";
import { makeBoard } from "./boards";
import { areasOf, type SplashPuzzle } from "./splash";

type Def = Omit<SandboxDef<SplashPuzzle, unknown, unknown>, "game">;

export const params: Def["params"] = [
  { key: "width", label: "Width", value: 60, min: 36, max: 66, step: 6 },
  { key: "height", label: "Height", value: 80, min: 48, max: 88, step: 8 },
  { key: "colors", label: "Colors", value: 4, min: 3, max: 5 },
  { key: "shapes", label: "Shapes", value: 12, min: 6, max: 14 },
  // a chosen tier sets the extra taps itself
  { key: "extra", label: "Extra taps", value: 2, min: 0, max: 3, when: (values) => !values.tier },
];

/** Easy has 3 taps to spare, super hard none. */
export const make: Def["make"] = ({ width, height, colors, shapes, extra, tier }, rng) => {
  const puzzle = makeBoard({ width, height }, colors, shapes, rng);
  return puzzle && { puzzle, rules: { attempts: puzzle.shortest + (tier ? 4 - tier : extra) } };
};

/** By the taps to spare first, then the length of the way: 100 per grade, see `grades` in play.tsx. */
export const effort: Def["effort"] = (puzzle, { attempts = puzzle.shortest }) =>
  (3 - (attempts - puzzle.shortest)) * 100 + puzzle.shortest;

export const report: Def["report"] = (puzzle, { attempts }) => [
  ["Fewest taps", puzzle.shortest],
  ["Taps allowed", attempts ?? "Any"],
  ["Areas", areasOf(puzzle, puzzle.cells).length],
];

export const presets = [
  { name: "Puddle", icon: "Droplets", values: { width: 48, height: 64, colors: 3, shapes: 10 } },
  { name: "Pond", icon: "Waves", values: { width: 60, height: 80, colors: 4, shapes: 12 } },
  { name: "Lake", icon: "Mountain", values: { width: 66, height: 88, colors: 5, shapes: 13 } },
];
