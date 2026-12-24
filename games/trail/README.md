# Trail

Draw one line through every cell, passing the numbers in order. Status: rules and chapter 1 are agreed, not built yet;
players see the old screen. Called Arukone until version 0.5.
What all games share (score, stars, coins, tools, saving) is in [DESIGN.md](../../docs/DESIGN.md).

## Rules

- One line goes from 1 to the last number and passes the numbers in order.
- It passes every cell exactly once, and cannot cross a wall.
- Following the rules wins. No level needs a guess, and so each has one solution.

## Ways of thinking

| Thinking | What the player sees | Effort |
|---|---|---|
| Two ways | a cell has only two open sides, so the line goes through them | 1 |
| No loops | this link would close a loop | 2 |
| In order | this link would put the numbers out of order | 4 |
| What if | a dead end some steps later. Not in chapter 1 | 12 |

## Plan of chapter 1

| Level | Board | Holds |
|---|---|---|
| 1–3 | 4×4 | walls, only the first and last number: Two ways |
| 4–6 | 5×5 | No loops |
| 7–11 | 5×5, 6×6 | numbers without walls: In order |
| 12–14 | 6×6, 7×7 | numbers and walls |
| 15, bonus | 5×5 | relaxed |
| 16–19 | 7×7, 8×8 | longer |
| 20, boss | 8×8 | time limit of 1.75 times the estimated time |

At most 8×8, so that a cell is about 41 px on a phone.

## Why the old generator is not used for levels

Of 100 levels of the old generator, 96 had more than one solution. Its paths are kept: for the new levels, numbers and
walls are added until the bot can finish without guessing, and those not needed are taken away.
