/** The sandbox of this game: its params, presets, generator, and bot report. */
import type { SandboxDef } from "@game-center/ui/sandbox";
import { ORBIT_TIERS } from "./difficulty";
import { generateOrbitBoard } from "./generator";
import { countSolutions, rateOrbit, type OrbitLevelPuzzle } from "./reason";

type Def = Omit<SandboxDef<OrbitLevelPuzzle, unknown, unknown>, "game">;

export const params: Def["params"] = [
  { key: "size", label: "Board size", value: 6, min: 4, max: 8, step: 2 },
  { key: "filled", label: "Filled cells", value: 14, min: 0, max: 40 },
  { key: "links", label: "Links", value: 6, min: 0, max: 20 },
  { key: "unique", label: "One solution only", value: 1, min: 0, max: 1, toggle: true },
];

export const make: Def["make"] = ({ size, filled, links, unique }, rng) => {
  const made = generateOrbitBoard({
    gridSize: size, targetInitCount: filled, targetLinksCount: links, seed: Math.floor(rng() * 2 ** 31), tier: ORBIT_TIERS[0],
  });
  if (!made) return null;
  const puzzle = { size: made.size, grid: made.puzzle, constraints: made.constraints };
  return unique && countSolutions(puzzle) !== 1 ? null : { puzzle, rules: {} };
};

export const effort: Def["effort"] = (puzzle) => rateOrbit(puzzle)?.effort ?? null;

export const report: Def["report"] = (puzzle) => {
  const rating = rateOrbit(puzzle);
  return [
    ["Solutions", countSolutions(puzzle) > 1 ? "2 or more" : countSolutions(puzzle)],
    ...(rating
      ? ([
          ["Estimated time", `${rating.par} s`],
          ["Effort", rating.effort],
          ["Neighbours", rating.steps.neighbours],
          ["Count", rating.steps.count],
          ["Whole line", rating.steps.line],
          ["What if", rating.steps.whatIf],
          ["Guess", rating.steps.free],
        ] as [string, string | number][])
      : []),
  ];
};

export const presets = [
  { size: 4, filled: 7, links: 4 },
  { size: 4, filled: 5, links: 3 },
  { size: 4, filled: 4, links: 2 },
  { size: 6, filled: 22, links: 10 },
  { size: 6, filled: 18, links: 8 },
  { size: 6, filled: 14, links: 6 },
  { size: 6, filled: 10, links: 6 },
  { size: 6, filled: 8, links: 4 },
  { size: 8, filled: 30, links: 14 },
].map((values, i) => ({ name: ORBIT_TIERS[i].name, icon: ORBIT_TIERS[i].icon, values }));
