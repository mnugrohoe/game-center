/** The sandbox of this game: its params, presets, generator, and bot report. */
import type { SandboxDef } from "@game-center/ui/sandbox";
import { findAnswers, makeSudoku } from "./generator";
import type { Size } from "./grid";
import { rateSudoku, type SudokuLevelPuzzle } from "./reason";
import { TECHNIQUES } from "./techniques";

type Def = Omit<SandboxDef<SudokuLevelPuzzle, unknown, unknown>, "game">;

const SIZES: Size[] = [4, 6, 9];

const nameOf = (n: number): string => `${n}. ${TECHNIQUES[n - 1].name}`;

export const params: Def["params"] = [
  { key: "shape", label: "Board", value: 3, min: 1, max: SIZES.length, show: (n) => `${SIZES[n - 1]}×${SIZES[n - 1]}` },
  { key: "givens", label: "Digits given, percent", value: 40, min: 25, max: 70 },
  { key: "upTo", label: "Heaviest technique", value: TECHNIQUES.length, min: 2, max: TECHNIQUES.length, show: nameOf },
  { key: "atLeast", label: "Needs at least", value: 1, min: 1, max: TECHNIQUES.length, show: nameOf },
];

export const make: Def["make"] = ({ shape, givens, upTo, atLeast }, rng) => {
  const size = SIZES[shape - 1];
  const puzzle = makeSudoku(size, Math.round((size * size * givens) / 100), rng);
  const rating = puzzle && rateSudoku(puzzle, upTo);
  return puzzle && rating && rating.hardest >= atLeast ? { puzzle, rules: {} } : null;
};

export const report: Def["report"] = (puzzle) => {
  const rating = rateSudoku(puzzle);
  const solutions = findAnswers(puzzle.size, puzzle.givens, 2).length;
  return [
    ["Solutions", solutions > 1 ? "2 or more" : solutions],
    ["Digits given", puzzle.givens.filter(Boolean).length],
    ...(rating
      ? ([
          ["Estimated time", `${rating.par} s`],
          ["Effort", rating.effort],
          ["Heaviest technique", `${rating.hardest}. ${TECHNIQUES[rating.hardest - 1]?.name}`],
          ...TECHNIQUES.flatMap(({ id, name }, i) => (rating.steps[id] ? [[`${i + 1}. ${name}`, rating.steps[id]]] : [])),
        ] as [string, string | number][])
      : [["Needs a guess", "yes"] as [string, string]]),
  ];
};

export const presets = [
  { name: "4×4", icon: "sprout", values: { shape: 1, givens: 45, upTo: 3, atLeast: 1 } },
  { name: "6×6", icon: "leaf", values: { shape: 2, givens: 45, upTo: 3, atLeast: 1 } },
  { name: "Singles", icon: "flame", values: { shape: 3, givens: 45, upTo: 3, atLeast: 1 } },
  { name: "Subsets", icon: "zap", values: { shape: 3, givens: 30, upTo: 11, atLeast: 4 } },
  { name: "Fish and wings", icon: "crown", values: { shape: 3, givens: 25, upTo: TECHNIQUES.length, atLeast: 12 } },
];
