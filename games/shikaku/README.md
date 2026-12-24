# Shikaku

Divide the grid into rectangles that match their numbers. Status: rules, bot, and chapter 1 are built; the board on the
shared engine is next, so players still see the old screen.
What all games share (score, stars, coins, tools, saving) is in [DESIGN.md](../../docs/DESIGN.md).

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

## How boards are made

`src/lib/tiles.ts` lays random rectangles until the board is full. The largest is a sixth of the board, from 6 to 12
cells; rectangles one cell wide are picked less often, and most numbers 2 are merged into a neighbour. It then moves the
numbers inside their rectangles until the bot can finish the board. The old generator, which cuts the board with
straight lines, stays for the sandbox.
