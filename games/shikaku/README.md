# Shikaku

Divide the grid into rectangles that match their numbers. Status: chapter 1 is built; the owner still has to play it on a phone.
What all games share (score, stars, coins, tools, saving) is in [DESIGN.md](../../docs/DESIGN.md).

## In the game

| Level map | Playing | A wrong rectangle |
|---|---|---|
| ![Shikaku: level map](ss/map.webp) | ![Shikaku: a level in progress](ss/play.webp) | ![Shikaku: a rectangle without a number, red, and the reason](ss/mistake.webp) |

| Hint | How to play | Won |
|---|---|---|
| ![Shikaku: a hint draws a rectangle and marks its reason](ss/hint.webp) | ![Shikaku: a page of the guide](ss/guide.webp) | ![Shikaku: the win dialog](ss/win.webp) |

## Rules

- Every rectangle holds exactly one number, and has that many cells.
- The rectangles cover the whole board and never overlap.
- The smallest number is 2.
- Following the rules wins. No level needs a guess, and so each has one solution.

A rectangle that breaks a rule is a mistake only when the player goes on somewhere else. Drawing over it or removing
it is still correcting it.

## Ways of thinking

| Thinking | What the player sees | Effort | Time |
|---|---|---|---|
| Only one fits | a number has one possible rectangle | 1 | 3 s |
| Only one reaches | a cell can be covered by one number only | 2 | 5 s |
| Always covered | every rectangle of a number covers the same cells, so others stay out | 4 | 9 s |
| No room | a rectangle here would leave a number or a cell without room | 6 | 14 s |
| What if | the same, some steps later. Not in chapter 1 | 12 | 25 s |

The bot always takes the easiest step. Fewer numbers that are ready make the search longer: cost × (1 + 1 / (1 + ready)).

## Chapter 1

| Level | Board | Numbers | Thinking it brings | Estimated time |
|---|---|---|---|---|
| 1–4 | 5×5 | 5–7 | Only one fits | 27–36 s |
| 5–9 | 6×6 | 8–9 | Only one reaches | 49–77 s |
| 10–12 | 7×7 | 8–11 | more of it | 63–90 s |
| 13–14 | 8×8 | 11 | Always covered | 90–116 s |
| 15, bonus | 6×6 | 9 | relaxed | 44 s |
| 16 | 8×10 | 12 | Always covered | 160 s |
| 17–19 | 8×10, 9×11 | 16–19 | No room in 17 and 19; 18 is a long run of the earlier ways | 186–275 s |
| 20, boss | 10×12 | 24 | all four | 354 s, limit 620 s |

These numbers come from the frozen `src/lib/levels.json`; the times are estimates of the bot, not of players. The boss
gives 1.75 times the estimated time. A board is at most 10×12, so that a cell is about 32 px on a phone.

## Chapters 2 to 6

| Chapter | Levels | Boards | Estimated time of a level | Boss |
|---|---|---|---|---|
| 2. Orchard | 14 | 5×5 to 9×11 | 29 to 307 s | 307 s, limit 540 s |
| 3. River Fields | 24 | 6×6 to 10×12 | 55 to 389 s | 389 s, limit 690 s |
| 4. Terraces | 12 | 7×7 to 10×12 | 73 to 470 s | 470 s, limit 830 s |
| 5. Old Town | 18 | 6×6 to 10×12 | 55 to 522 s | 522 s, limit 920 s |
| 6. Harvest | 12 | 7×7 to 10×12 | 69 to 570 s | 570 s, limit 1000 s |

100 levels in all. Every chapter has one bonus before its last stretch and ends with its boss. The plans are in
`src/lib/levels.build.test.ts`; the times are estimates of the bot, not of players.

## The board answers

| The player | The board |
|---|---|
| drags from corner to corner | a rectangle follows the finger, clamped to the board, and a label above the board counts it, such as 3 × 2 = 6; rectangles that it will replace fade |
| lets go | draws the rectangle; one cell is nothing. A drag back to its first cell is given up |
| taps a rectangle | removes it. A tap on an empty cell does nothing |
| leaves a rectangle that breaks a rule | it turns red and shakes after 500 ms, and a sentence says why |
| draws a rectangle that keeps the rules but cannot stay | it looks like any other until Check |
| uses a keyboard | Enter on one corner, then on the other; twice on the same cell removes; Escape gives up |

The board looks like its 3D art: open cells are dark tiles in a tray, and every rectangle is one solid block with a darker
lower edge. The colors of the rectangles only tell them apart. The theme is a garden: a green ground, square level markers, and
plots beside the path.

## Tools

| Tool | In Shikaku |
|---|---|
| Hint | draws the next sure rectangle and marks the number or cell that explains it; a rectangle that cannot stay goes first |
| Check | marks in red the rectangles that make the board impossible to finish |
| Add time | 60 seconds more, on the boss |
| Auto-solve | shows the solution |

## How boards are made

`src/lib/tiles.ts` lays random rectangles until the board is full. The largest is a sixth of the board, from 6 to 12
cells; rectangles one cell wide are picked less often, and most numbers 2 are merged into a neighbour. It then moves the
numbers inside their rectangles until the bot can finish the board. The old generator, which cuts the board with
straight lines, stays for the sandbox.
