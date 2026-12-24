# Orbit

Fill the grid with suns and moons. Status: chapter 1 is built; the owner still has to play it on a phone.
What all games share (score, stars, coins, tools, saving) is in [DESIGN.md](../../docs/DESIGN.md).

## In the game

| Level map | Playing | A broken rule |
|---|---|---|
| ![Orbit: level map](ss/map.webp) | ![Orbit: a level in progress](ss/play.webp) | ![Orbit: six suns in one row, marked red](ss/mistake.webp) |

| Hint | How to play | Won |
|---|---|---|
| ![Orbit: the new entry and the cell that explains it](ss/hint.webp) | ![Orbit: a page of the guide](ss/guide.webp) | ![Orbit: the win dialog](ss/win.webp) |

## Rules

1. Every row and column has as many suns as moons.
2. Never three of the same in a row.
3. `=` joins two equal cells, `×` joins two different ones.

- Following the rules is winning. A puzzle may have several solutions, and every one of them wins.
- Two equal rows are allowed, so there are only three rules to learn.

## Ways of thinking

The bot solves a level with the lightest one that works. It gives each step an effort, and more when few cells can be solved next.

| Thinking | Example | Effort | First in chapter 1 |
|---|---|---|---|
| neighbours | two suns side by side: a moon follows | 1 | level 1 |
| count | the line has all its suns: the rest are moons | 2 | level 5 |
| whole line | every possible filling has the same symbol here | 4 | level 10 |
| what if | the other symbol leads to a dead end | 10 | later chapters |

## Chapter 1: First Light

| Level | Board | Empty cells | Links | Neighbours | Count | Whole line | Estimated time |
|---|---|---|---|---|---|---|---|
| 1 | 4×4 | 9 | 3 | 9 | 0 | 0 | 29 s |
| 2 | 4×4 | 9 | 3 | 9 | 0 | 0 | 31 s |
| 3 | 4×4 | 10 | 4 | 10 | 0 | 0 | 33 s |
| 4 | 4×4 | 10 | 4 | 10 | 0 | 0 | 38 s |
| 5 | 4×4 | 9 | 4 | 8 | 1 | 0 | 34 s |
| 6 | 6×6 | 14 | 6 | 13 | 1 | 0 | 45 s |
| 7 | 4×4 | 10 | 4 | 7 | 3 | 0 | 43 s |
| 8 | 6×6 | 14 | 6 | 10 | 4 | 0 | 52 s |
| 9 | 6×6 | 22 | 8 | 17 | 5 | 0 | 74 s |
| 10 | 6×6 | 14 | 4 | 10 | 3 | 1 | 60 s |
| 11 | 6×6 | 24 | 10 | 17 | 6 | 1 | 89 s |
| 12 | 6×6 | 22 | 6 | 12 | 8 | 2 | 103 s |
| 13 | 6×6 | 24 | 6 | 18 | 5 | 1 | 99 s |
| 14 | 6×6 | 26 | 4 | 15 | 9 | 2 | 118 s |
| 15, bonus | 4×4 | 9 | 3 | 7 | 2 | 0 | 37 s |
| 16 | 6×6 | 28 | 8 | 21 | 5 | 2 | 115 s |
| 17 | 6×6 | 26 | 4 | 15 | 8 | 3 | 122 s |
| 18 | 6×6 | 30 | 10 | 23 | 5 | 2 | 124 s |
| 19 | 6×6 | 30 | 10 | 19 | 6 | 5 | 143 s |
| 20, boss | 6×6 | 30 | 10 | 23 | 4 | 3 | 125 s, limit 220 s |

These numbers come from the frozen `src/lib/levels.json`; the times are estimates of the bot, not of players. The middle columns count the steps of each kind. The boss gives 1.75 times the estimated time.

## Chapters 2 to 6

| Chapter | Levels | Boards | Estimated time of a level | Boss |
|---|---|---|---|---|
| 2. Twin Moons | 14 | 4×4 to 6×6 | 37 to 134 s | 134 s, limit 240 s |
| 3. Long Night | 22 | 4×4 to 8×8 | 32 to 170 s | 170 s, limit 300 s |
| 4. Solstice | 12 | 4×4 to 8×8 | 41 to 189 s | 189 s, limit 340 s |
| 5. Eclipse | 18 | 4×4 to 8×8 | 41 to 186 s | 186 s, limit 330 s |
| 6. Aurora | 14 | 6×6 to 8×8 | 49 to 175 s | 175 s, limit 310 s |

100 levels in all. Every chapter has one bonus before its last stretch and ends with its boss. The plans are in
`src/lib/levels.build.test.ts`; the times are estimates of the bot, not of players.

## The board answers

The board is a tray with one toy block per cell; a fixed cell is a lower, darker block. The map lies among planets.

| The player | The board |
|---|---|
| taps a cell | empty, sun, moon, empty |
| taps a fixed cell | the cell shakes |
| breaks a rule: three in a row, a link, or too many of one symbol in a line | the cells or the link turn red after half a second, also while the line is not full |
| leaves a broken rule and goes on to another cell | one mistake |

## Tools

| Tool | In Orbit |
|---|---|
| Hint | corrects a wrong entry, or else fills the easiest cell. The new entry has a solid blue border, the cells that explain it a dashed one, and a sentence says why |
| Check | marks entries with which the rules can no longer be met; the mark stays until the entry is put right |
| Add time | 60 seconds more, on the boss |
| Auto-solve | shows one finished board |
