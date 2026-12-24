# Trail

Draw one line through every cell, passing the numbers in order. Status: chapter 1 is built; the owner still has to play it
on a phone. Called Arukone until version 0.5.
What all games share (score, stars, coins, tools, saving) is in [DESIGN.md](../../docs/DESIGN.md).

## In the game

| Level map | Playing | Mistake |
|---|---|---|
| ![Trail: level map](ss/map.webp) | ![Trail: a line through part of the board](ss/play.webp) | ![Trail: a red loop and the reason](ss/mistake.webp) |

| Hint | How to play | Won |
|---|---|---|
| ![Trail: a drawn link and the cell that explains it](ss/hint.webp) | ![Trail: a page of the guide](ss/guide.webp) | ![Trail: the win dialog](ss/win.webp) |

## Rules

- One line goes from 1 to the last number and passes the numbers in order.
- It passes every cell exactly once, and cannot cross a wall.
- Following the rules wins. No level needs a guess, and so each has one solution.
- A loop, numbers out of order, and the last number reached while cells are left over are mistakes, never a loss. Each
  broken piece of the line counts once.

## Ways of thinking

| Thinking | What the player sees | Effort | Time per link |
|---|---|---|---|
| Two ways | a cell has no other side left than the ones the line needs | 1 | 1.5 s |
| No loops | the other side would close a loop | 2 | 4 s |
| In order | the other side would put the numbers out of order, or reach the last number too early | 4 | 7 s |

The bot draws one link at a time and always takes the easiest way. There is no "what if": no level needs it, and no
board that the sandbox makes does.

## Chapter 1: First Trail

| Levels | Board | Holds |
|---|---|---|
| 1–3 | 4×4 | walls, only the first and last number: Two ways |
| 4–6 | 5×5 | No loops |
| 7–11 | 5×5, 6×6 | numbers without walls: In order |
| 12–14 | 6×6, 7×7 | numbers and walls |
| 15, bonus | 5×5 | relaxed |
| 16–19 | 7×7, 8×8 | longer |
| 20, boss | 8×8 | time limit of 1.75 times the estimated time |

| Level | Board | Numbers | Walls | Estimated time |
|---|---|---|---|---|
| 1 | 4×4 | 2 | 2 | 25 s |
| 2 | 4×4 | 2 | 2 | 25 s |
| 3 | 4×4 | 2 | 3 | 25 s |
| 4 | 5×5 | 2 | 4 | 40 s |
| 5 | 5×5 | 2 | 5 | 40 s |
| 6 | 5×5 | 2 | 4 | 45 s |
| 7 | 5×5 | 8 | 0 | 70 s |
| 8 | 5×5 | 6 | 0 | 75 s |
| 9 | 5×5 | 8 | 0 | 85 s |
| 10 | 6×6 | 8 | 0 | 120 s |
| 11 | 6×6 | 9 | 0 | 125 s |
| 12 | 6×6 | 5 | 5 | 85 s |
| 13 | 6×6 | 6 | 5 | 95 s |
| 14 | 7×7 | 7 | 9 | 115 s |
| 15, bonus | 5×5 | 2 | 4 | 40 s |
| 16 | 7×7 | 7 | 8 | 125 s |
| 17 | 7×7 | 5 | 8 | 140 s |
| 18 | 8×8 | 9 | 11 | 155 s |
| 19 | 8×8 | 8 | 9 | 170 s |
| 20, boss | 8×8 | 12 | 6 | 185 s, limit 330 s |

These numbers come from the frozen `src/lib/levels.json`; the times are estimates of the bot, not of players. At most
8×8, so that a cell is about 41 px on a phone.

`src/lib/boards.ts` makes the boards: a random line through every cell, then numbers and walls until the bot finishes
without guessing, then those not needed are taken away. Of 100 levels of the old generator, 96 had more than one solution,
so only its way of making the line is kept.

## Chapters 2 to 6

| Chapter | Levels | Boards | Estimated time of a level | Boss |
|---|---|---|---|---|
| 2. Winding Way | 12 | 5×5 to 6×6 | 35 to 135 s | 135 s, limit 240 s |
| 3. Hill Path | 18 | 5×5 to 7×7 | 40 to 150 s | 150 s, limit 270 s |
| 4. Deep Woods | 10 | 6×6 to 8×8 | 60 to 200 s | 200 s, limit 350 s |
| 5. High Pass | 24 | 5×5 to 8×8 | 75 to 270 s | 270 s, limit 480 s |
| 6. Summit | 16 | 6×6 to 8×8 | 60 to 275 s | 270 s, limit 480 s |

100 levels in all. Every chapter has one bonus before its last stretch and ends with its boss. The plans are in
`src/lib/levels.build.test.ts`; the times are estimates of the bot, not of players.

## The board answers

| The player | The board |
|---|---|
| drags from cell to cell | draws the line. A cell takes two links, the first and last number one, and no link goes through a wall |
| drags back from the end of a line | rubs it out. One undo takes the whole drag back |
| drags along a finished part of a line | follows it and changes nothing |
| drags into a wall or a full cell | the line waits where it is, without a gap |
| cuts a corner | the line goes through the cell the finger clipped, or the only one that works |
| taps a cell, then its neighbour | draws or rubs out that link; the second cell stays selected, to go on |
| taps the selected cell again | rubs out the whole piece of line through it |
| breaks a rule | the piece turns red and dashed, its numbers turn red, and a sentence names the rule |
| wins | the numbers hop in the order of the line |

The line, the numbers, and the walls are flat, which reads well on a small cell. The map is a way among hills and stones.

## Tools

| Tool | In Trail |
|---|---|
| Hint | rubs out a wrong link and marks its two cells, or else draws the next one in blue and marks the cell that explains it with a dashed border |
| Check | marks the links that are not part of the answer |
| Add time | 60 seconds more, on the boss |
| Auto-solve | draws the whole line |
