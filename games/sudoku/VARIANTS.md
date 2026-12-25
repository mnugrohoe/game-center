# Sudoku variants: what exists, and what it would take

A survey of <https://crackingthecryptic.com/filter> on 2026-12-24, to decide which variant to build next. The rules are
in our own words. Those puzzles belong to their authors: **we copy none**, our puzzles are generated.

## How much was read

The site lists 3587 puzzles. We read the rules of 296 of them, spread over its types (all of GAS, 22 to 45 of each other
type), and opened a few boards. The share column is how many of the 296 mention the rule; it was counted by searching for
words, so read it as rough.

Types on the site and their size: Classic 77, Killer 521, Domino 185, Sandwich 68, Thermo 218, Miracle 26, GAS 8, Line
799, Chess 60, Arrow 300, Fog 198, Other 1127. A type is a shelf, not a rule: most puzzles mix several rules.

## Board shapes seen

- 9×9 with 3×3 boxes, by far the most common. Also 4×4 to 8×8, 6×6 boards without drawn boxes (the regions are part of
  the puzzle), and an 11×11 board with a 9×9 Sudoku inside it.
- Clues between two cells (dots, X and V), in circles on a corner of four cells, along lines, and **outside the grid**
  (sandwich, little killer, skyscraper). Outside clues need a margin around our board.
- Cages that cover only part of the board, some without a sum.
- Fog: the board is hidden and opens around correct digits.

## Rules

"Fit" says what our engine needs: **lines** = clues on cells and a few new techniques, like thermo; **margin** = also
room around the board; **engine** = the puzzle is no longer "place digits into known regions".

| Rule | What it asks | Share of 296 | Fit |
|---|---|---|---|
| Killer cage | the cells of a cage differ and add to its sum | 63 | built |
| Diagonal | a marked diagonal holds each digit once | 62 | built |
| Kropki dot | white: neighbours differ by 1; black: one is twice the other | 58 | lines |
| Arrow | the digits on an arrow add up to the digit in its circle | 49 | lines |
| Thermo | digits rise from the bulb | 42 | built |
| Anti-knight | a chess knight's step apart never holds the same digit | 40 | lines (only peers) |
| Odd or even cell | a marked cell is odd, or even | 28 | lines (only candidates) |
| Fog | cells are revealed by correct digits | 22 | a way of showing, on any variant |
| Sandwich | outside clue: the sum between the 1 and the 9 of a line | 18 | margin |
| XV | X joins two cells adding to 10, V to 5 | 14 | lines |
| German whisper | neighbours on the line differ by at least 5 | 14 | lines |
| Little killer | outside clue: the sum along a diagonal, digits may repeat | 12 | margin |
| Palindrome | the line reads the same both ways | 12 | lines |
| Snake, path, loop | draw a shape that the digits obey | 12 | engine |
| Shading | decide which cells are shaded | 11 | engine |
| Region sum line | every box cuts the line into pieces with the same sum | 10 | lines |
| Anti-king | a king's step apart never holds the same digit | 9 | lines (only peers) |
| Greater or less | a sign between cells | 7 | lines |
| Jigsaw | odd shapes in place of boxes | 4 | built |
| Skyscraper | outside clue: how many digits are seen as heights | 4 | margin |
| Renban line | the line holds consecutive digits in any order | 4 | lines |
| Clone | shaded shapes hold the same digits in the same places | 4 | lines |
| Entropic, modular | each three along a line or box take one of each group | 3 | lines |
| Between line | digits on the line lie between its two end circles | 3 | lines |
| Zipper line | pairs equally far from the middle add up to the middle | 2 | lines |
| Non-consecutive | neighbours never differ by 1 | 3 | lines (only rules) |

Also seen once or twice: extra regions, X-sum, quadruple, indexing, clues where some lie, counting circles, and the
setter's own inventions.

## Suggested order

1. **Kropki and XV** — small drawings between cells, one technique each, very common.
2. **Anti-knight and anti-king** — only the list of peers changes; no new drawing.
3. **Arrow** — a line and a circle; sums already exist from Killer.
4. **German whisper, renban, palindrome** — lines like thermo.
5. **Sandwich** — the first that needs the margin outside the board.
6. **Fog** — a presentation that works on every variant above.

Left out on purpose: snake, loop, shading, and chaos construction. They ask the player to draw or deduce shapes, which
needs other input, other checks, and another generator.

## Built in the sandbox

Since this survey, these play in the sandbox, with hints and tier: Anti-knight, Anti-king, Kropki, XV, odd and even,
arrow, German whisper, renban, palindrome, sandwich, little killer, skyscraper, non-consecutive, greater or less, clone,
between, zipper, region sum, entropic, and modular. Fog is a switch on top of the variants that draw inside the board.
The "Fit" column above is from before. Their drawings are also shown at `/sandbox/sudoku/boards`. None is in a released
level.

Not built: snake, path, loop, and shading (they need another kind of input), and the rules seen only once or twice.

## Adding one

A rule needs: a field in `Spec` (`src/lib/grid.ts`), a technique that only removes what the rule forbids
(`src/lib/techniques.ts`), its check in `conflictsOf` (`src/lib/rules.ts`), a filter for the generator
(`allowedBy` in `src/lib/generator.ts`), how it is stored (`src/lib/levels.ts`), how it is drawn (`Lines` in
`src/components/PlayBoard.tsx`), and a line in `src/lib/recipes.ts`. Then run the soundness test in
`src/lib/variants.test.ts`.
