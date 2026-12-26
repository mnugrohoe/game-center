# Tower

Find the hidden colors from the clues. Status: chapter 1 is built; the owner still has to play it on a phone.
What all games share (score, stars, coins, tools, saving) is in [DESIGN.md](../../docs/DESIGN.md).

## In the game

| Level map | Playing | Check |
|---|---|---|
| ![Tower: level map](ss/map.webp) | ![Tower: a level in progress](ss/play.webp) | ![Tower: a clue marked red that the guess does not fit](ss/check.webp) |

| Hint | How to play | Won |
|---|---|---|
| ![Tower: a slot opened by a hint, with a blue border](ss/hint.webp) | ![Tower: a page of the guide](ss/guide.webp) | ![Tower: the win dialog](ss/win.webp) |

## Rules

- A row of colors is hidden. Each guess gets a clue: a full dot for every color in the right place, a ring for every
  color that is right but in the wrong place. The clue does not say which colors it means.
- A color counts once: two reds in a guess with one red in the answer give one dot or ring.
- There is one answer. This is the exception to "following the rules wins".
- The level is lost when the guesses run out. There is no time limit.
- The screen says whether colors can repeat in the answer. A guess may always repeat a color.
- Some guesses are on the board from the start. They cost nothing.
- Every try mixes the colors, given guesses included: just as hard, but the answer cannot be learned by heart.
- A guess more than the bot needs on average counts as one mistake in the score.

## Ways of thinking

1. A guess with no dots and no rings rules out all its colors.
2. Dots and rings together tell how many colors of the guess are in the answer.
3. Compare two guesses: what changed in the row explains what changed in the clue.
4. Only guess a row that fits every clue so far.

The bot does the fourth: it picks any row that fits all clues, 300 games per level. Its time is 1.5 s per slot and 5 s per
earlier clue to keep in mind, for every guess. A level is harder with more open answers and with fewer guesses.

## Chapter 1: First Floors

| Level | Slots | Colors | Repeats | Given guesses | Open answers | Bot needs | Guesses | Estimated time |
|---|---|---|---|---|---|---|---|---|
| 1 | 3 | 4 | no | 2 | 2 | 2 | 6 | 29 s |
| 2 | 3 | 4 | no | 2 | 4 | 2 | 6 | 34 s |
| 3 | 3 | 4 | no | 1 | 6 | 3 | 6 | 33 s |
| 4 | 3 | 4 | no | 1 | 9 | 3 | 6 | 33 s |
| 5 | 4 | 5 | no | 2 | 4 | 3 | 8 | 49 s |
| 6 | 4 | 5 | no | 2 | 8 | 3 | 8 | 51 s |
| 7 | 4 | 5 | no | 1 | 12 | 3 | 8 | 43 s |
| 8 | 4 | 5 | no | 2 | 15 | 3 | 8 | 57 s |
| 9 | 4 | 5 | no | 1 | 44 | 4 | 8 | 60 s |
| 10 | 4 | 5 | yes | 2 | 13 | 3 | 8 | 57 s |
| 11 | 4 | 5 | yes | 2 | 20 | 3 | 8 | 56 s |
| 12 | 4 | 5 | yes | 1 | 62 | 4 | 8 | 58 s |
| 13 | 4 | 5 | yes | 2 | 41 | 3 | 8 | 66 s |
| 14 | 4 | 5 | yes | 1 | 92 | 4 | 8 | 59 s |
| 15, bonus | 3 | 4 | no | 1 | 6 | 3 | 6 | 32 s |
| 16 | 4 | 5 | yes | 1 | 75 | 4 | 7 | 56 s |
| 17 | 4 | 5 | yes | 1 | 145 | 4 | 7 | 64 s |
| 18 | 4 | 5 | yes | 2 | 27 | 3 | 7 | 62 s |
| 19 | 4 | 5 | yes | 0 | 625 | 5 | 7 | 66 s |
| 20, boss | 4 | 5 | yes | 0 | 625 | 5 | 6 | 66 s |

These numbers come from `src/lib/levels.json`; the times are estimates of the bot, not of players. "Bot needs" is
the average, rounded up; the bot won every game within the guesses. Because the colors are mixed, two levels that differ only
in color names would be the same level, so nearly every level has its own given guesses. In levels 12 and 18 colors can
repeat but do not. Five slots come from chapter 2 on.

## Chapters 2 to 6

| Chapter | Levels | Boards | Estimated time of a level | Boss |
|---|---|---|---|---|
| 2. Stairwell | 10 | 3 to 4 slots | 30 to 67 s | 67 s, 7 guesses |
| 3. Mezzanine | 16 | 3 to 5 slots | 30 to 73 s | 72 s, 8 guesses |
| 4. Clock Room | 22 | 4 to 5 slots | 43 to 86 s | 73 s, 7 guesses |
| 5. Rooftops | 14 | 4 to 5 slots | 44 to 81 s | 81 s, 7 guesses |
| 6. Spire | 18 | 4 to 5 slots | 49 to 83 s | 82 s, 6 guesses |

100 levels in all. Every chapter has one bonus before its last stretch and ends with its boss. The plans are in
`src/lib/levels.build.test.ts`; the times are estimates of the bot, not of players.

## The board answers

The tower stands on a tray that grows with it, and a new floor drops onto it. The map lies among building blocks.

| The player | The board |
|---|---|
| taps a color | it fills the first empty slot |
| taps a filled slot | the slot is empty again |
| taps Guess | the row joins the tower with its clue, and a sentence says the clue in words. This cannot be undone |
| repeats a guess | Guess stays off and a sentence says why; no guess is lost |
| taps an earlier guess | it is copied into the current row, but not over a slot opened by a hint |
| runs out of guesses | Try again, Add one guess, or Show the answer. After seeing the answer this try cannot go on |

The tower grows upwards, with the current row on top. From 6 rows on, the rows are lower. On a 360×740 screen a
tower of 8 rows or more still scrolls a little; the rows, colors, and Guess stay in view.

## Tools

| Tool | In Tower |
|---|---|
| Hint | opens one slot with a blue border; it stays filled in the next guesses |
| Check | marks the clues that the current row does not fit, also when the row is not full |
| Add guess | one more guess, once per try, also after a loss. It is "Add time" in the bag of the other games |
| Auto-solve | plays the answer |

## Colors

Red `#f0616d` plus, yellow `#ffc54a` star, green `#8fe0c2` triangle, blue `#9ccbff` line, purple `#c9a7ff` diamond. Every
color has its own sign, shown when "Color patterns" is on in Settings; otherwise the pegs are plain.
