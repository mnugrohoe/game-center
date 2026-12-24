# Kings

Place one king in every row, column, and region. Status: chapter 1 is built; the owner still has to play it on a phone.
What all games share (score, stars, coins, tools, saving) is in [DESIGN.md](../../docs/DESIGN.md).

## In the game

| Level map | Playing | Mistake |
|---|---|---|
| ![Kings: level map](ss/map.webp) | ![Kings: two kings and the dots they cause](ss/play.webp) | ![Kings: two red kings in one column, and the reason](ss/mistake.webp) |

| Hint | How to play | Won |
|---|---|---|
| ![Kings: two cells crossed out, and the cells that explain it](ss/hint.webp) | ![Kings: a page of the guide](ss/guide.webp) | ![Kings: the win dialog](ss/win.webp) |

## Rules

- Every row, every column, and every region has exactly one king.
- Kings never touch, not even at a corner.
- Following the rules wins. No level needs a guess, and so each has one solution.
- Two kings that break a rule are one mistake, never a loss. A cross is a note and never a mistake.

## Ways of thinking

| Thinking | What the player sees | Effort | Time |
|---|---|---|---|
| One cell left | a row, column, or region has one cell where a king can stand | 1 | 3 s |
| One line | a region lies in one row or column, so the rest of that line is out; or the other way around | 2 | 5 s |
| No room | a king here would block every cell of another row, column, or region | 4 | 9 s |
| Two lines | two regions lie in two lines, so the rest of those lines is out; or the other way around | 6 | 14 s |
| What if | a king here leads to a dead end some steps later. Not in chapter 1 | 12 | 25 s |

The bot always takes the easiest step. Fewer places to go on make the search longer: cost × (1 + 1 / places).

## Chapter 1: First Court

| Level | Board | One cell left | One line | No room | Two lines | Estimated time |
|---|---|---|---|---|---|---|
| 1 | 5×5 | 5 | 0 | 0 | 0 | 29 s |
| 2 | 5×5 | 5 | 0 | 0 | 0 | 34 s |
| 3 | 5×5 | 5 | 1 | 0 | 0 | 40 s |
| 4 | 5×5 | 5 | 2 | 0 | 0 | 50 s |
| 5 | 6×6 | 6 | 0 | 1 | 0 | 48 s |
| 6 | 6×6 | 6 | 3 | 1 | 0 | 72 s |
| 7 | 6×6 | 6 | 2 | 2 | 0 | 84 s |
| 8 | 6×6 | 6 | 3 | 2 | 0 | 93 s |
| 9 | 6×6 | 6 | 3 | 3 | 0 | 112 s |
| 10 | 7×7 | 7 | 1 | 1 | 1 | 91 s |
| 11 | 7×7 | 7 | 3 | 1 | 1 | 111 s |
| 12 | 7×7 | 7 | 3 | 2 | 1 | 125 s |
| 13 | 7×7 | 7 | 2 | 3 | 1 | 125 s |
| 14 | 7×7 | 7 | 3 | 4 | 2 | 170 s |
| 15, bonus | 6×6 | 6 | 2 | 1 | 0 | 67 s |
| 16 | 8×8 | 8 | 0 | 2 | 1 | 106 s |
| 17 | 8×8 | 8 | 2 | 2 | 1 | 126 s |
| 18 | 8×8 | 8 | 5 | 3 | 2 | 166 s |
| 19 | 8×8 | 8 | 5 | 6 | 2 | 220 s |
| 20, boss | 8×8 | 8 | 2 | 3 | 2 | 149 s, limit 270 s |

These numbers come from the frozen `src/lib/levels.json`; the times are estimates of the bot, not of players. The middle
columns count the steps of the bot. The boss gives 1.75 times the estimated time. At most 8×8 in chapter 1, so that a cell
is about 40 px on a phone.

`src/lib/regions.ts` makes the boards: it places the kings, grows a region around each, then moves borders until one
solution is left. The random boards of the sandbox nearly always have many solutions.

## Chapters 2 to 6

| Chapter | Levels | Boards | Estimated time of a level | Boss |
|---|---|---|---|---|
| 2. Rose Garden | 16 | 5×5 to 8×8 | 38 to 166 s | 166 s, limit 300 s |
| 3. Great Hall | 10 | 6×6 to 8×8 | 70 to 174 s | 174 s, limit 310 s |
| 4. Winter Keep | 24 | 6×6 to 8×8 | 75 to 225 s | 220 s, limit 390 s |
| 5. War Room | 12 | 6×6 to 8×8 | 70 to 303 s | 303 s, limit 540 s |
| 6. Coronation | 18 | 5×5 to 8×8 | 50 to 358 s | 358 s, limit 630 s |

100 levels in all. Every chapter has one bonus before its last stretch and ends with its boss. The plans are in
`src/lib/levels.build.test.ts`; the times are estimates of the bot, not of players.

## The board answers

A king is a crown that drops onto its cell. The map lies among castle towers.

| The player | The board |
|---|---|
| taps a cell | empty, cross, king, empty |
| swipes | empty cells on the way are crossed out; starting on a cross clears crosses. Kings stay. One undo takes the whole swipe back |
| places a king | a faint dot shows every cell where no king can stand any more. These cells can still be tapped |
| breaks a rule | after half a second both kings shake on a red plate, and a sentence names the rule |
| wins | the kings hop, row by row |

## Tools

| Tool | In Kings |
|---|---|
| Hint | does one step of thinking: crosses out cells or places a king. Light plates show what changed, dashed borders show why. A wrong king or cross is corrected first |
| Check | marks kings and crosses that make the board impossible to finish |
| Add time | 60 seconds more, on the boss |
| Auto-solve | shows all kings |

## Colors

Eight soft colors in this order: `#f7a8c4`, `#8fe0c2`, `#c9a7ff`, `#ffd97a`, `#9ccbff`, `#ffa78a`, `#ddd6ee`, `#c5e384`. A thick dark
border with round corners separates the regions, so the game does not depend on seeing color.
