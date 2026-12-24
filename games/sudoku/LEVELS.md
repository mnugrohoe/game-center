# Picking Sudoku levels

**On hold.** The owner wants main levels to be generated another way, not yet decided. Build no chapter until then; try
variants in the sandbox. The table below was measured before one-cell cages were removed, so the killer rows may be off.

For whoever adds the next chapter, a person or an agent. A level is three words, **variant, board size, and grade**, and
the builder makes the puzzle. Nothing here is copied from another site: every puzzle is generated.

## Add a chapter

1. Read the tables below and write the plan in `src/lib/levels.build.test.ts` (`PLANS`), one line per level:
   `{ variant: "jigsaw", size: 6, grade: "easy", at: 0.3 }`. `at` picks inside the grade: 0 is the lightest puzzle
   found, 1 the heaviest. The last level has `kind: "boss"`; one other may be `"bonus"`.
2. `BUILD_LEVELS=1 pnpm exec vitest run games/sudoku/src/lib/levels.build.test.ts` appends the chapter to
   `levels.json`. It never rewrites a level.
3. Add the chapter's name in `src/play.tsx` (`chapters`).
4. In `src/lib/levels.test.ts`, add the hash of the new chapter to `released`: run the test, and copy the new
   hash from the failure.
5. Take the used plan out of `PLANS`, run the checks, and play the first and the boss level.

A chapter can be made again while it is not on `master`: delete it from `levels.json`. On `master` it is frozen.

## Variants

| `variant` | Rule on top of rows and columns | Boxes |
|---|---|---|
| `classic` | none | yes |
| `jigsaw` | odd shapes take the place of the boxes | shapes |
| `diagonal` | both long diagonals hold each number once | yes |
| `thermo` | numbers rise from the bulb of each thermometer | yes |
| `killer` | each cage adds up to its number, with no repeats | yes |
| `jigsawThermo` | jigsaw and thermo | shapes |
| `diagonalKiller` | diagonal and killer | yes |

## What can be asked

Effort is the sum of the costs of every step, so a small board cannot be heavy. Grades start at effort 40 (normal), 80
(hard), and 130 (super); these cuts are our own. In 60 tries the builder found (✓ many, ~ a few, — none):

| Variant | 4×4 | 6×6 easy / normal / hard / super | 9×9 all four grades |
|---|---|---|---|
| classic | easy | ✓ — ~ — | ✓ |
| jigsaw | easy | ✓ — — ~ | ✓ |
| diagonal | easy | ✓ — ~ ✓ | ✓ |
| thermo | easy | ✓ ✓ ~ ~ | ✓ |
| killer | easy | ✓ ~ ~ — | ✓ |
| jigsawThermo | easy | ✓ ~ ~ ~ | ✓ |
| diagonalKiller | easy | ✓ — ~ — | ✓ |

The builder tries 3000 times, so a "~" works and a "—" mostly does not.

## Shape of a chapter

- One new rule per chapter. Start it on 4×4 or 6×6 at easy, then 9×9.
- Lengths differ from chapter to chapter.
- The grade goes up inside a chapter; after a hard level an easier one is welcome.
- End with the boss (it gets a time limit of 1.75 × the estimate).

## Suggested order

Not built, and free to change.

| Chapter | Name | Levels | Plan |
|---|---|---|---|
| 2 | Jigsaw Yard | about 16 | jigsaw 4×4 and 6×6 easy, 9×9 easy to hard |
| 3 | Cross Roads | about 14 | diagonal 6×6, 9×9 easy to hard |
| 4 | Warm Front | about 18 | thermo 6×6, 9×9 easy to hard |
| 5 | Sum Cellar | about 18 | killer 4×4 and 6×6, 9×9 easy to super |
| 6 | Deep End | about 14 | classic 9×9 hard and super, then the two mixed variants |

## More variants

What else exists, and what each would take to build: [VARIANTS.md](VARIANTS.md).

## Where the ideas come from

- Variant rules: <https://eev.ee/fyi/variant-sudoku/>, <https://www.gmpuzzles.com/blog/category/sudoku/>
- Rating a puzzle by its techniques: <https://hodoku.sourceforge.net/en/docs_cre.php>
- The pad and the variant scene: <https://sudokupad.app/>, <https://crackingthecryptic.com/apps>
