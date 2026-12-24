# Trio

Find three cards that belong together. Status: chapter 1 is built; the owner still has to play it on a phone.
What all games share (score, stars, coins, tools, saving) is in [DESIGN.md](../../docs/DESIGN.md).

## In the game

| Level map | Playing | No trio |
|---|---|---|
| ![Trio: level map](ss/map.webp) | ![Trio: a level in progress](ss/play.webp) | ![Trio: three cards marked red, and the reason](ss/mistake.webp) |

| Hint | How to play | Won |
|---|---|---|
| ![Trio: two cards picked, cards without a trio dimmed by Check](ss/hint.webp) | ![Trio: a page of the guide](ss/guide.webp) | ![Trio: the win dialog](ss/win.webp) |

## Rules

A card has four features with three values each, so there are 81 cards:

| Feature | Values |
|---|---|
| shape | diamond, hourglass, heart |
| color | orange, green, purple |
| filling | outline, striped, solid |
| number | 1, 2, 3 |

- Three cards are a trio when each feature is the same on all three or different on all three.
- Every valid trio counts, and reaching the target wins. The target may be lower than the number of trios on the board.
- The cards stay on the board and can serve in another trio. The same trio counts once.
- Three cards that are no trio are one mistake, never a loss.

## Ways of thinking

Two cards decide the third: take two, think of the third, look for it. The more features differ, the harder a trio is to see.
The bot takes the easiest trio each time. Its effort grows with the number of cards and of features in play, and falls when
more trios are left to find.

| Trio | Cost |
|---|---|
| 1 feature differs | 1 |
| 2 features differ | 1.6 |
| 3 features differ | 2.4 |
| all 4 differ | 3.2 |

## Chapter 1: First Trios

Two features are shape and color, the third is number, the fourth is filling.

| Level | Cards | Features | Target | 1 differs | 2 differ | 3 differ | 4 differ | Estimated time |
|---|---|---|---|---|---|---|---|---|
| 1 | 6 | 2 | 1 of 3 | 1 | 0 | 0 | 0 | 10 s |
| 2 | 6 | 2 | 1 of 2 | 0 | 1 | 0 | 0 | 11 s |
| 3 | 6 | 2 | 2 of 3 | 2 | 0 | 0 | 0 | 15 s |
| 4 | 6 | 2 | 2 of 2 | 0 | 2 | 0 | 0 | 21 s |
| 5 | 9 | 3 | 2 of 4 | 2 | 0 | 0 | 0 | 23 s |
| 6 | 9 | 3 | 2 of 3 | 1 | 1 | 0 | 0 | 29 s |
| 7 | 9 | 3 | 3 of 4 | 2 | 1 | 0 | 0 | 40 s |
| 8 | 9 | 3 | 2 of 3 | 0 | 1 | 1 | 0 | 38 s |
| 9 | 9 | 3 | 3 of 3 | 1 | 1 | 1 | 0 | 69 s |
| 10 | 9 | 4 | 2 of 3 | 1 | 1 | 0 | 0 | 39 s |
| 11 | 12 | 4 | 2 of 5 | 0 | 2 | 0 | 0 | 47 s |
| 12 | 9 | 4 | 2 of 2 | 0 | 1 | 1 | 0 | 76 s |
| 13 | 12 | 4 | 3 of 5 | 1 | 1 | 1 | 0 | 82 s |
| 14 | 12 | 4 | 3 of 3 | 1 | 1 | 1 | 0 | 150 s |
| 15, bonus | 9 | 3 | 2 of 4 | 1 | 1 | 0 | 0 | 25 s |
| 16 | 12 | 4 | 3 of 3 | 0 | 2 | 1 | 0 | 153 s |
| 17 | 12 | 4 | 4 of 4 | 1 | 2 | 1 | 0 | 170 s |
| 18 | 12 | 4 | 3 of 3 | 1 | 0 | 1 | 1 | 195 s |
| 19 | 12 | 4 | 4 of 4 | 1 | 1 | 0 | 2 | 230 s |
| 20, boss | 12 | 4 | 4 of 4 | 0 | 2 | 2 | 0 | 185 s, limit 330 s |

These numbers come from the frozen `src/lib/levels.json`; the times are estimates of the bot, not of players. The middle columns count the trios the bot takes. The boss gives 1.75 times the estimated time.
At most 12 cards on any board, so that three columns fit a phone.

## Chapters 2 to 6

| Chapter | Levels | Boards | Estimated time of a level | Boss |
|---|---|---|---|---|
| 2. Full Spread | 18 | 9 to 12 cards | 20 to 225 s | 225 s, limit 400 s |
| 3. Quick Eyes | 12 | 6 to 12 cards | 15 to 229 s | 229 s, limit 410 s |
| 4. Deep Deck | 24 | 9 to 12 cards | 36 to 257 s | 257 s, limit 450 s |
| 5. Wild Shuffle | 10 | 6 to 12 cards | 24 to 252 s | 252 s, limit 450 s |
| 6. Grand Match | 16 | 9 to 12 cards | 57 to 278 s | 278 s, limit 490 s |

100 levels in all. Every chapter has one bonus before its last stretch and ends with its boss. The plans are in
`src/lib/levels.build.test.ts`; the times are estimates of the bot, not of players.

## The board answers

The cards are toy blocks on a tray, dealt when a level opens. The map lies among loose cards.

| The player | The board |
|---|---|
| taps a card | the card rises with a yellow border; a second tap puts it back |
| taps the third card | the three are checked at once, without a button. This cannot be undone |
| finds a trio | the cards hop and the trio fills a place above the board, upright, its three cards below each other; there are as many places as the target |
| is wrong | the cards shake with a red border, and a sentence names the feature that does not fit |
| repeats a trio | its place lights up and a sentence says so; no mistake |

## Tools

| Tool | In Trio |
|---|---|
| Hint | picks two cards of a trio with a blue border; Hint again takes the third |
| Check | dims the cards that are in no trio left |
| Add time | 60 seconds more, on the boss |
| Auto-solve | shows every trio on the board |

## Card colors

On `mist`, a triad, 120° apart: orange `#e55f06`, green `#07401e`, purple `#864eda`. The green has to be this dark: a lighter
one looks like the orange to a color-blind player. All have a contrast of at least 3:1 and stay apart for color-blind
players. Measure again before changing one.
