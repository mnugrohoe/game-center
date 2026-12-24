# Sudoku

| ![Sudoku: level map](ss/map.webp) | ![Sudoku: a 9×9 level in progress](ss/play.webp) |
|---|---|

Fill the board so that every row, column, and box holds each number exactly once. Boards are 4×4 (boxes 2×2), 6×6
(boxes 2×3), and 9×9. Every puzzle has exactly one answer and needs no guess.

## The pad

The player picks cells and then enters something in them: a number, a corner mark, a center mark, or a color. Marks and
colors are the player's own and never count. A placed number takes its mark from the cells it sees.

- A drag picks several cells; the button for several cells does the same with taps. One entry, one undo.
- A mark comes off only when every picked cell has it. A given can be colored but not changed.
- Erase takes the numbers first, then the marks, then the colors.
- The numbers fill the middle of the pad: 2×2 for a 4×4 board, 2×3 (two across) for 6×6, 3×3 for 9×9.
  The four modes are on their right; undo, redo, several cells, and erase are around them. Restart is in the pause window, not on the pad, so that a
  slip cannot wipe a board.
- Keys: arrows (with Shift to pick more), 1–9, Backspace, and Z, X, C, V for the four modes.

## Variants and levels

Classic, Jigsaw, Diagonal, Thermo, Killer, Jigsaw thermo, and Diagonal killer, on 4×4, 6×6, or 9×9. A variant shows its
rule above the board. The guide to picking levels is [LEVELS.md](LEVELS.md). The released levels are all classic.

The sandbox also plays Anti-knight, Anti-king, Kropki, XV, Odd and even, Arrow, German whisper, Renban, Palindrome,
Sandwich, Little killer, and Skyscraper. Their dots, lines, and clues are `marks` on the puzzle (`src/lib/marks.ts`),
and each rule is defined once in `src/lib/clues.ts`, which the hints, the solver, the generator, and the red cells all
read. Not every dot or sign is drawn, so a missing one means nothing. X is always 10 and V is 5.

## Sandbox: tier and seed

Choosing a tier picks the share of given digits from the level recipes and keeps only a puzzle of that tier; the digits
slider then has no effect. The same settings and seed give the same puzzle, until the generator changes: a level must
store its puzzle, not only its seed. 4×4 boards are only ever Easy (Anti-king 4×4 makes nothing at all), and 6×6 is
rarely Super hard. Other combinations were not found in 200 seeds either, such as Anti-knight and Diagonal killer at
6×6 Normal; the sandbox then says so.

## Killer helper

Pick cells on a cage board and the line above it adds them up: the sums of the cages they touch (and how many cells
those cover), the numbers already in the picked cells, and any touched cage that is over or wrong. The touched cages
are drawn solid. Pick one cell of each cage you want to add.

When those cages cover whole rows, columns, or boxes, the line shows the **rule of 45** instead: the cells sticking out
(their sum minus 45 for each), or the cells left open inside (45 for each minus their sum), with the digit sets when the
cells cannot repeat. Those cells get the dashed outline. It shows for at most 6 cells.

## Ways of thinking

`src/lib/techniques.ts` lists them from light to heavy. The rating, hints, level builder, and sandbox read that list; a
step always uses the first one that works. The cost is the effort of one use; the estimated time is 2.5 seconds per
point of effort.

| No. | Technique | Cost |
|---|---|---|
| 1 | Full house | 1 |
| 2 | Hidden single | 2 |
| 3 | Naked single | 3 |
| 4–17 | Variants only: cage single, thermometer order, odd or even, dots, X and V, the three lines, arrow, cage sums, rule of 45, and the three outside clues | 3–5 |
| 18–19 | Pointing, claiming | 6, 7 |
| 20–25 | Naked and hidden pair, triple, quad | 8–20 |
| 26–29 | X-Wing, Skyscraper, 2-String Kite, Empty rectangle | 22–26 |
| 30–32 | Swordfish, Unique rectangle (types 1, 2, 4), BUG+1 | 28–29 |
| 33–36 | XY-Wing, XYZ-Wing, W-Wing, Simple coloring | 30–33 |
| 37–40 | Finned X-Wing, Jellyfish, finned Swordfish, finned Jellyfish | 34–44 |
| 41–43 | XY-Chain, alternating chain, ALS-XZ | 46–60 |

Not included: forcing chains and other trial and error, and rare patterns such as Sue de Coq and Exocet. Unique
rectangles and BUG+1 rely on the puzzle having one answer, and are left out on every board with a rule that tells two
places of a number apart: all variants but jigsaw.

## Chapter 1

Singles only: levels 1–4 are 4×4, 5–12 are 6×6 (level 11 is the bonus), 13–20 are 9×9 with fewer and fewer numbers
given, and 20 is the boss with a time limit of 1.75 times its estimated time.
