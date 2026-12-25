/** The sandbox of this game: its params, presets, generator, and bot report. */
import { GRADES } from "@game-center/puzzle-core/game/grade";
import type { SandboxDef } from "@game-center/ui/sandbox";
import { addFog } from "./fog";
import { findAnswers, makeSudoku } from "./generator";
import type { Size } from "./grid";
import { rateSudoku, type SudokuLevelPuzzle } from "./reason";
import { canFog, GIVEN, VARIANTS, type Variant } from "./recipes";
import { TECHNIQUES } from "./techniques";

type Def = Omit<SandboxDef<SudokuLevelPuzzle, unknown, unknown>, "game">;

const SIZES: Size[] = [4, 6, 9];
const KINDS = Object.keys(VARIANTS) as Variant[];


const nameOf = (n: number): string => `${n}. ${TECHNIQUES[n - 1].name}`;
/** The number of a technique, as the sliders count it. */
const at = (id: string): number => TECHNIQUES.findIndex((technique) => technique.id === id) + 1;
const foggy = ({ variant, fog }: Record<string, number>): boolean => fog === 1 && canFog(KINDS[variant - 1]);

export const params: Def["params"] = [
  { key: "variant", label: "Variant", value: 1, min: 1, max: KINDS.length, list: true, show: (n) => VARIANTS[KINDS[n - 1]].name },
  { key: "fog", label: "Fog", value: 0, min: 0, max: 1, toggle: true, when: ({ variant }) => canFog(KINDS[variant - 1]) },
  { key: "shape", label: "Board", value: 3, min: 1, max: SIZES.length, show: (n) => `${SIZES[n - 1]}×${SIZES[n - 1]}` },
  { key: "givens", label: "Digits given, percent", value: 40, min: 0, max: 70, when: (values) => values.tier === 0 && !foggy(values) },
  { key: "upTo", label: "Heaviest technique", value: TECHNIQUES.length, min: at("nakedSingle"), max: TECHNIQUES.length, show: nameOf },
  { key: "atLeast", label: "Needs at least", value: 1, min: 1, max: TECHNIQUES.length, show: nameOf },
];

export const make: Def["make"] = (values, rng) => {
  const { variant, shape, tier, givens, upTo, atLeast } = values;
  const size = SIZES[shape - 1];
  const grade = tier > 0 ? GRADES[tier - 1] : null;
  // A tier picks its own share of given digits, as the level recipes do.
  const fog = foggy(values);
  // Given digits light their cells, so a fog puzzle keeps as few as it can.
  const share = fog ? 0 : grade ? GIVEN[grade][1] + rng() * (GIVEN[grade][0] - GIVEN[grade][1]) : givens / 100;
  const made = makeSudoku({ ...VARIANTS[KINDS[variant - 1]].rules, size, givens: Math.round(size * size * share) }, rng);
  const puzzle = made && fog ? addFog(made, rng) : made;
  const rating = puzzle && rateSudoku(puzzle, upTo);
  return puzzle && rating && rating.hardest >= atLeast ? { puzzle, rules: {} } : null;
};

export const effort: Def["effort"] = (puzzle) => rateSudoku(puzzle)?.effort ?? null;

export const report: Def["report"] = (puzzle) => {
  const rating = rateSudoku(puzzle);
  const solutions = findAnswers(puzzle, puzzle.givens, 2).length;
  return [
    ["Solutions", solutions > 1 ? "2 or more" : solutions],
    ["Digits given", puzzle.givens.filter(Boolean).length],
    ...(rating
      ? ([
          ["Estimated time", `${rating.par} s`],
          ["Effort", rating.effort],
          ["Heaviest technique", nameOf(rating.hardest)],
          ...TECHNIQUES.flatMap(({ id }, i) => (rating.steps[id] ? [[nameOf(i + 1), rating.steps[id]]] : [])),
        ] as [string, string | number][])
      : [["Needs a guess", "yes"] as [string, string]]),
  ];
};

const preset = (name: string, icon: string, variant: Variant, shape: number, givens: number, upTo: string, atLeast = "fullHouse") => ({
  name,
  icon,
  values: { variant: KINDS.indexOf(variant) + 1, shape, tier: 0, givens, upTo: at(upTo), atLeast: at(atLeast) },
});

const LAST = TECHNIQUES[TECHNIQUES.length - 1].id;

export const presets = [
  preset("4×4", "sprout", "classic", 1, 45, "nakedSingle"),
  preset("6×6", "leaf", "classic", 2, 45, "nakedSingle"),
  preset("Singles", "flame", "classic", 3, 45, "nakedSingle"),
  preset("Subsets", "zap", "classic", 3, 30, "hiddenPair", "pointing"),
  preset("Fish and wings", "crown", "classic", 3, 25, LAST, "nakedTriple"),
  preset("Jigsaw", "shapes", "jigsaw", 2, 30, LAST),
  preset("Thermo", "thermometer", "thermo", 3, 25, LAST),
  preset("Killer", "boxes", "killer", 3, 0, LAST),
];
