/** The sandbox of this game: its params, presets, generator, and bot report. */
import type { SandboxDef } from "@game-center/ui/sandbox";
import { TOWER_DIFF_TIERS } from "./difficulty";
import { answersLeft, completions, rateTower, type Row, type TowerLevelPuzzle } from "./reason";

type Def = Omit<SandboxDef<TowerLevelPuzzle, unknown, unknown>, "game">;

export const params: Def["params"] = [
  { key: "slots", label: "Slots", value: 4, min: 3, max: 5 },
  { key: "colors", label: "Colors", value: 5, min: 3, max: 5 },
  { key: "repeats", label: "Colors can repeat", value: 1, min: 0, max: 1, toggle: true },
  { key: "given", label: "Guesses given", value: 1, min: 0, max: 3 },
  { key: "attempts", label: "Guesses allowed", value: 8, min: 3, max: 10 },
];

export const make: Def["make"] = ({ slots, colors, repeats, given: count, attempts }, rng) => {
  const shape = { slots, colors, repeats: repeats === 1 };
  const all = completions(shape, Array.from({ length: slots }, () => null));
  if (all.length === 0) return null;
  const pick = (): Row => all[Math.floor(rng() * all.length)];
  const answer = pick();
  const given = Array.from({ length: count }, pick);
  if (new Set([answer, ...given].map(String)).size <= count) return null;
  const { expected } = rateTower({ ...shape, answer, given }, attempts);
  return { puzzle: { ...shape, answer, given, expected }, rules: { attempts } };
};

export const effort: Def["effort"] = (puzzle, { attempts = 8 }) => rateTower(puzzle, attempts).effort;

export const report: Def["report"] = (puzzle, { attempts = 8 }) => {
  const rating = rateTower(puzzle, attempts);
  return [
    ["Answers open at the start", answersLeft(puzzle, puzzle.given, puzzle.answer).length],
    ["Guesses the bot needs", rating.expected],
    ["Bot wins", `${Math.round(rating.wins * 100)}%`],
    ["Estimated time", `${rating.par} s`],
  ];
};

export const presets = [
  { slots: 3, colors: 4, repeats: 0, given: 2, attempts: 6 },
  { slots: 3, colors: 4, repeats: 0, given: 1, attempts: 6 },
  { slots: 4, colors: 5, repeats: 0, given: 2, attempts: 8 },
  { slots: 4, colors: 5, repeats: 0, given: 1, attempts: 8 },
  { slots: 4, colors: 5, repeats: 1, given: 2, attempts: 8 },
  { slots: 4, colors: 5, repeats: 1, given: 1, attempts: 8 },
  { slots: 4, colors: 5, repeats: 1, given: 1, attempts: 7 },
  { slots: 4, colors: 5, repeats: 1, given: 0, attempts: 7 },
  { slots: 5, colors: 5, repeats: 1, given: 0, attempts: 8 },
].map((values, i) => ({ name: TOWER_DIFF_TIERS[i].name, icon: TOWER_DIFF_TIERS[i].icon, values }));
