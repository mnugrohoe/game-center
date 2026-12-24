/** The sandbox of this game: its params, presets, generator, and bot report. */
import { gradeOf, GRADES } from "@game-center/puzzle-core/game/grade";
import type { SandboxDef } from "@game-center/ui/sandbox";
import { findAnswers, makeSudoku } from "./generator";
import type { Size } from "./grid";
import { rateSudoku, type SudokuLevelPuzzle } from "./reason";
import { GIVEN, GRADE_CUTS, VARIANTS, type Variant } from "./recipes";
import { TECHNIQUES } from "./techniques";

type Def = Omit<SandboxDef<SudokuLevelPuzzle, unknown, unknown>, "game">;

const SIZES: Size[] = [4, 6, 9];
const KINDS = Object.keys(VARIANTS) as Variant[];

const TIERS = ["Any", "Easy", "Normal", "Hard", "Super hard"];
const tierOf = (effort: number): string => TIERS[GRADES.indexOf(gradeOf(effort, GRADE_CUTS)) + 1];

const nameOf = (n: number): string => `${n}. ${TECHNIQUES[n - 1].name}`;
/** The number of a technique, as the sliders count it. */
const at = (id: string): number => TECHNIQUES.findIndex((technique) => technique.id === id) + 1;

export const params: Def["params"] = [
  { key: "variant", label: "Variant", value: 1, min: 1, max: KINDS.length, show: (n) => VARIANTS[KINDS[n - 1]].name },
  { key: "shape", label: "Board", value: 3, min: 1, max: SIZES.length, show: (n) => `${SIZES[n - 1]}×${SIZES[n - 1]}` },
  { key: "tier", label: "Tier", value: 0, min: 0, max: GRADES.length, show: (n) => TIERS[n] },
  { key: "givens", label: "Digits given, percent", value: 40, min: 0, max: 70, when: ({ tier }) => tier === 0 },
  { key: "upTo", label: "Heaviest technique", value: TECHNIQUES.length, min: at("nakedSingle"), max: TECHNIQUES.length, show: nameOf },
  { key: "atLeast", label: "Needs at least", value: 1, min: 1, max: TECHNIQUES.length, show: nameOf },
];

export const make: Def["make"] = ({ variant, shape, tier, givens, upTo, atLeast }, rng) => {
  const size = SIZES[shape - 1];
  const grade = tier > 0 ? GRADES[tier - 1] : null;
  // A tier picks its own share of given digits, as the level recipes do.
  const share = grade ? GIVEN[grade][1] + rng() * (GIVEN[grade][0] - GIVEN[grade][1]) : givens / 100;
  const puzzle = makeSudoku({ ...VARIANTS[KINDS[variant - 1]].rules, size, givens: Math.round(size * size * share) }, rng);
  const rating = puzzle && rateSudoku(puzzle, upTo);
  if (!puzzle || !rating || rating.hardest < atLeast) return null;
  return grade && gradeOf(rating.effort, GRADE_CUTS) !== grade ? null : { puzzle, rules: {} };
};

export const report: Def["report"] = (puzzle) => {
  const rating = rateSudoku(puzzle);
  const solutions = findAnswers(puzzle, puzzle.givens, 2).length;
  return [
    ["Solutions", solutions > 1 ? "2 or more" : solutions],
    ["Digits given", puzzle.givens.filter(Boolean).length],
    ...(rating
      ? ([
          ["Estimated time", `${rating.par} s`],
          ["Tier", tierOf(rating.effort)],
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
