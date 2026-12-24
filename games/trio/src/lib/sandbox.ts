/** The sandbox of this game: its params, presets, generator, and bot report. */
import type { SandboxDef } from "@game-center/ui/sandbox";
import { shuffle } from "@game-center/puzzle-core";
import { deck, type Features } from "./deck";
import { SET_TIERS } from "./difficulty";
import { decodeCard } from "./levels";
import { allTrios, rateTrios, type TrioPuzzle } from "./reason";

type Def = Omit<SandboxDef<TrioPuzzle, unknown, unknown>, "game">;

export const params: Def["params"] = [
  { key: "cards", label: "Cards", value: 12, min: 6, max: 15, step: 3 },
  { key: "features", label: "Features", value: 4, min: 2, max: 4 },
  { key: "target", label: "Trios to find", value: 3, min: 1, max: 6 },
];

export const make: Def["make"] = ({ cards, features, target }, rng) => {
  const all = deck(features as Features);
  const puzzle = { cards: shuffle(all, rng).slice(0, cards).map(decodeCard) };
  return rateTrios(puzzle, target) ? { puzzle, rules: { target } } : null;
};

export const effort: Def["effort"] = (puzzle, { target = 1 }) => rateTrios(puzzle, target)?.effort ?? null;

export const report: Def["report"] = (puzzle, { target = 1 }) => {
  const rating = rateTrios(puzzle, target);
  return [
    ["Trios on the board", allTrios(puzzle.cards).length],
    ...(rating
      ? ([
          ["Estimated time", `${rating.par} s`],
          ["Effort", rating.effort],
          ["1 feature differs", rating.steps[1]],
          ["2 features differ", rating.steps[2]],
          ["3 features differ", rating.steps[3]],
          ["All 4 differ", rating.steps[4]],
        ] as [string, string | number][])
      : []),
  ];
};

export const presets = [
  { cards: 6, features: 2, target: 1 },
  { cards: 6, features: 2, target: 2 },
  { cards: 9, features: 3, target: 2 },
  { cards: 9, features: 3, target: 3 },
  { cards: 9, features: 4, target: 2 },
  { cards: 12, features: 4, target: 2 },
  { cards: 12, features: 4, target: 3 },
  { cards: 12, features: 4, target: 4 },
  { cards: 15, features: 4, target: 5 },
].map((values, i) => ({ name: SET_TIERS[i].name, icon: SET_TIERS[i].icon, values }));
