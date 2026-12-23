# Sets

Find three cards that belong together. Status: chapter 1 is built; the owner still has to play it on a phone.
What all games share (score, stars, coins, tools, saving) is in [DESIGN.md](../../docs/DESIGN.md).

## In the game

| Level map | Playing | No Set |
|---|---|---|
| ![Sets: level map](ss/map.webp) | ![Sets: a level in progress](ss/play.webp) | ![Sets: three cards marked red, and the reason](ss/mistake.webp) |

| Hint | How to play | Won |
|---|---|---|
| ![Sets: two cards picked, cards without a Set dimmed by Check](ss/hint.webp) | ![Sets: a page of the guide](ss/guide.webp) | ![Sets: the win dialog](ss/win.webp) |

## Rules

A card has four features with three values each, so there are 81 cards:

| Feature | Values |
|---|---|
| shape | diamond, hourglass, heart |
| color | orange, green, purple |
| filling | outline, striped, solid |
| number | 1, 2, 3 |

- Three cards are a Set when each feature is the same on all three or different on all three.
- Every valid Set counts, and reaching the target wins. The target may be lower than the number of Sets on the board.
- The cards stay on the board and can serve in another Set. The same Set counts once.
- Three cards that are no Set are one mistake, never a loss.

## Ways of thinking

Two cards decide the third: take two, think of the third, look for it. The more features differ, the harder a Set is to see.
The bot takes the easiest Set each time. Its effort grows with the number of cards and of features in play, and falls when
more Sets are left to find.

| Set | Cost |
|---|---|
| 1 feature differs | 1 |
| 2 features differ | 1.6 |
| 3 features differ | 2.4 |
| all 4 differ | 3.2 |

## Chapter 1: First Sets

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

These numbers come from the frozen `src/lib/levels.json`; the times are estimates of the bot, not of players. The middle columns count the Sets the bot takes. The boss gives 1.75 times the estimated time.
At most 12 cards in chapter 1, so that three columns fit a phone.

## The board answers

| The player | The board |
|---|---|
| taps a card | the card rises with a yellow border; a second tap puts it back |
| taps the third card | the three are checked at once, without a button. This cannot be undone |
| finds a Set | the cards hop and the Set fills a place above the board, upright, its three cards below each other; there are as many places as the target |
| is wrong | the cards shake with a red border, and a sentence names the feature that does not fit |
| repeats a Set | its place lights up and a sentence says so; no mistake |

## Tools

| Tool | In Sets |
|---|---|
| Hint | picks two cards of a Set with a blue border; Hint again takes the third |
| Check | dims the cards that are in no Set left |
| Add time | 60 seconds more, on the boss |
| Auto-solve | shows every Set on the board |

## Card colors

On `mist`, a triad, 120° apart: orange `#e55f06`, green `#07401e`, purple `#864eda`. The green has to be this dark: a lighter
one looks like the orange to a color-blind player. All have a contrast of at least 3:1 and stay apart for color-blind
players. Measure again before changing one.
