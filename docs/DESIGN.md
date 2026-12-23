# Design

How the games play, what is saved, and which screens there are. Decided with the owner on 2026-12-23.
What we build and why is in [PRD.md](PRD.md); where the code goes is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Principles

- **One engine, many games.** The engine owns the clock, undo, levels, score, tools, coins, and saving.
  A game only supplies its rules, its board component, and its level catalogue.
- **Following the rules is winning.** A puzzle may have several solutions; every one of them wins.
  Check follows the rules as well: an entry is wrong only when the rules can no longer be met with it. Nothing compares
  the player's board with one stored solution. Auto-solve shows one finished board.
- **Each game may have its own generator.** Only the shape of the resulting level is shared.
- **Players get a level map, developers get a sandbox.** Seeds, parameters, tiers, and free
  generation exist only in the sandbox.

## Look

**Fun and relaxing.** A quiet night that turns into a sunrise as the player gets on. Decided with the owner on 2026-12-23.
Dials (antislop): ENERGY 2, RHYTHM 2, MOTION 2. Playful, never loud: nothing blinks, loops, or hurries the player.

| Choice | Reason |
|---|---|
| Dark violet night as the only theme | calm for the eyes, and the sunrise needs a night |
| Night, dusk, and dawn; sunlight yellow as the accent | one story in every game. Yellow means "go here" or "you earned this" |
| One soft colour per game | games are told apart at a glance; used on the game's card only |
| Fredoka for titles, Nunito for the rest | round letters feel friendly; Nunito stays readable when small |
| Solid lower edge on buttons, which sink when pressed | they feel like pieces of a toy |
| Hills and the sun | the motif: home, and the win dialog. More stars, higher sun |

- The tokens below live in `packages/ui/src/styles.css`. Use the token, never a loose hex value or time.

### Colours

| Token | Value | Use |
|---|---|---|
| `night` | `#14122b` | page background; text on light colours |
| `dusk` | `#3a2c63` | dialogs, tool buttons, upper end of the sky |
| `dawn` | `#f0957a` | horizon, warnings |
| `sunlight` | `#ffc54a` | main button, stars, sun, the current level |
| `moonlight` | `#9ccbff` | moon, tool icons, focus ring, hint |
| `mist` | `#f4effc` | main text |
| `haze` | `#c0b5e0` | secondary text, quiet buttons |
| `amber-edge` | `#b9741a` | lower edge of the main button |
| red 400 (Tailwind) | | a wrong entry, always with a border or a word |

Game cards: Mambo `#ffc54a`, Kings `#f7a8c4`, Shikaku `#8fe0c2`, Sets `#c9a7ff`, Arukone `#ffa78a`, Tower `#9ccbff`.
Text has a contrast of at least 4.5:1, also on a gradient at its lightest point.

### Type

| Text | Font and size |
|---|---|
| Name of the site | Fredoka 600, 36 px |
| Featured game, dialog title, map title | Fredoka 600, 24 to 30 px |
| Section title, card title, level title, level number | Fredoka 600, 20 px |
| Main button, chapter name | Fredoka, 18 px |
| Sentences | Nunito 400 or 600, 16 px |
| Card text, labels | Nunito, 14 px |
| Tool names, counters | Nunito 700, 12 px; nothing is smaller |

Sentence case everywhere, no wide letter spacing. Numbers that change use `tabular-nums`.

### Shape and controls

| Part | Standard |
|---|---|
| Main button (`play-button`) | one per screen or dialog; 48 px high, corners 16 px, 4 px lower edge |
| Quiet button (`play-button-quiet`) | everything else in a dialog; 44 px high, no background |
| Icon button (`play-icon-button`) | 44 px round, with an accessible name |
| Dialog | `dusk`, corners 24 px, 320 px wide at most, main action first |
| Card of a game | corners 24 px, dark lower edge |
| Width | board and dialog screens 448 px at most, home 896 px |

- Every control has the states hover, pressed (it sinks or shrinks), focus (4 px `moonlight` ring), and disabled (paler).
- Anything inside a box keeps a clear padding: at least 14% in a cell of a board, 16 px in a card, 24 px in a dialog.
- Touch targets are at least 44 px, except cells of large boards.

### Motion

| Moment | Token | Time |
|---|---|---|
| symbol placed | `pop` | 220 ms |
| fixed cell tapped | `shake` | 300 ms |
| dialog opens | `appear` | 350 ms; 700 ms later on a win |
| win: the board | `hop` | 450 ms, from one corner to the other, 40 ms per cell |
| win: the sun | `sunrise` | 1000 ms, after 850 ms |
| win: each star | `star` | 350 ms, from 1500 ms, 200 ms apart |

Motion only answers the player; nothing loops, and nothing blocks the next tap. When the device asks for less
motion, everything appears at once.

- The old screens keep their look until their game joins the engine.

### How to play

- Pages with pictures, one rule per page and one short sentence each. At most five pages.
- A picture is a small copy of the game's own board, never a screenshot: it changes along with the game.
- A rule shows two examples: right and wrong, or two right ones when it has two halves. A check or a cross stands next
  to each, and the board marks the mistake itself.
- Next, Back, Skip, or a swipe; the last page says Play. The clock stands still.
- It opens by itself before the first try of level 1, and always from the question mark.

## Art

Boards, pieces, lines, and icons are soft toy shapes. They are made in three.js on our own computer and
shipped as small WebP images; players never load three.js.

**The same in every game** (`scripts/art/kit.js`), so that the games look like one family:

| What | Standard |
|---|---|
| Material | smooth plastic with a small highlight, no texture, no metal |
| Light | one white light from the upper left (-2.5, 5, 9) plus even light from all sides; soft shadow to the lower right |
| Colour | the flat top of a piece has the colour in the settings, so it matches the CSS; `pnpm art` measures it. Nearly black colours come out a little lighter |
| Edges | always rounded; the lower edge shows, like our buttons |
| Shadow | on pieces that lie on a cell; not on blocks, trays, and cards |
| Board view | flat camera, tilted 18° so that the lower edge shows; one image is exactly one cell, a tray is two |
| Padding | what lies inside a cell keeps at least 14% of the cell free on every side, so it never presses against the box. `pnpm art` centres and shrinks a piece to fit. Only lines, walls, and signs between two cells may reach the side |
| Icon view | perspective camera, object turned 24° to the side and down, cropped to the object; for game icons and rewards only |
| Size | 192 px for a board piece, 256 px for an icon, 64 to 128 px for small signs |
| File | WebP, quality 88, transparent background |
| Weight | at most 12 KB per image and 100 KB per game; `pnpm art` stops above that |

**Different per game** (`settings` in `scripts/art/games/<id>.js`): colours, block height, corners, line width, shapes.
They are chosen when the game joins the engine. The files there now are drafts.

Starting values, to be changed per game: block 0.92 of a cell wide, 0.2 high, corner 0.09; a cell that cannot be
changed is lower (0.08); line radius 0.17.

Names: `icon`, `tray`, `open`, `fixed`, then what it is and which one, with hyphens: `region-3`, `peg-2`,
`link-equal`, `love-orange-solid`. Lines are `path-` and the sides they touch: `path-ns`, `path-ne`; one letter is an end.

To make the art of a game:

1. Set the colours and sizes in `settings`; add shapes to `parts.js` only when a second game needs them.
2. Run `pnpm art` and look at the sample board in the preview, on a phone width as well.
3. Run `pnpm art <id>`, commit the images, and write the final choices of the game in this section.

Rules for pieces:

- A board is put together from pieces, never one picture, so every board size works. Blocks and trays stretch
  as a `border-image` with 25% slices: the corners stay, the middle grows.
- A line has one image per direction. Never turn or mirror an image, because the light would turn too.
- Numbers and words stay text on top of a piece, at most 60% of the cell high.
  Only game icons may contain a number or a question mark.
- Selected, hinted, wrong, and pressed are CSS, not separate images.
- A meaning never depends on colour alone: add a mark, a shape, or a border.
- A piece must be clear on the smallest cell of the game on a 360 px phone. If not, make it simpler.
- Buttons and tools keep the `lucide` icons.

## Levels

- A winding level map per game, in chapters. Chapters differ in length; no code may assume a
  fixed number. Each chapter has its own name and colour. Own design and artwork.
- Winning a level opens the next one. Old levels can be replayed. There are no lives.
- Levels are a fixed catalogue in the repository, not generated while playing.
  First goal: about 100 levels per game; the number can grow.
- **A released level never changes.** Difficulty corrections apply to new levels only.

### Difficulty

Measured like the industry does it:

1. Before release, a bot solves each puzzle the way a person would and adds up the effort of every step.
2. After release, player data corrects the bot: attempts per win, time, and tools used.

Difficulty goes up and down, never in a straight line. Each chapter has its own plan with its own
length. The usual order:

| Part | Role |
|---|---|
| start | easy |
| middle | rises in waves |
| bonus stage | relaxed, gives a tool |
| after it | hard |
| last level | boss: a special rule, such as a time limit |

The next chapter starts easier than the boss before it.

A level is chosen by the thinking it needs, not only by its length: a chapter brings in one new way of thinking at a time.
A puzzle does not need to have only one solution. The boss gives 1.75 times the
estimated solving time.

Mambo, from light to heavy:

| Thinking | Example | First in chapter 1 |
|---|---|---|
| neighbours | two suns side by side: a moon follows | level 1 |
| count | the line has all its suns: the rest are moons | level 5 |
| whole line | every possible filling has the same symbol here | level 10 |
| what if | the other symbol leads to a dead end | later chapters |

Two equal rows are allowed in Mambo, so there are only three rules to learn.

The Mambo board answers like this:

| The player | The board |
|---|---|
| taps a cell | empty, sun, moon, empty |
| taps a fixed cell | the cell shakes |
| breaks a rule: three in a row, a link, or too many of one symbol in a line | the cells or the link turn red after half a second, also while the line is not full |
| uses Hint | the new entry has a solid blue border, the cells that explain it a dashed one, and a sentence says why |

Sets: three cards are a Set when each feature is the same on all three or different on all three. A Set is harder to see
the more features differ. Chapter 1:

| Levels | Cards | Features |
|---|---|---|
| 1 to 4 | 6 | symbol and color |
| 5 to 9 | 9 | count as well |
| 10 to 14 | 9 or 12 | texture as well |
| 15, bonus | 9 | without texture |
| 16 to 20 | 12 | all four, more Sets with three or four differences |

- Every valid Set counts, and reaching the target wins. The cards stay on the board and can serve in another Set.
- The same Set counts once; trying it again is not a mistake. Three cards that are no Set are one mistake, never a loss.
- At most 12 cards in chapter 1, so that three columns fit a phone.

The Sets board answers like this:

| The player | The board |
|---|---|
| taps a card | the card rises with a yellow border; a second tap puts it back |
| taps the third card | the three are checked at once, without a button. This cannot be undone |
| finds a Set | the cards hop and the Set fills a place above the board, upright, its three cards below each other; there are as many places as the target |
| is wrong | the cards shake with a red border, and a sentence names the feature that does not fit |
| repeats a Set | its place lights up and a sentence says so |
| uses Hint | two cards of a Set are picked with a blue border; Hint again takes the third |
| uses Check | cards that are in no Set left are dimmed |

Card colors on `mist` are a triad, 120° apart: orange `#e55f06`, green `#07401e`, purple `#864eda`. The green has to be this
dark: a lighter one looks like the orange to a color-blind player. All have a contrast of at least 3:1 and stay
apart for color-blind players. Measure again before changing one.

### Rules per level

A level can add a time limit, a number of attempts, or a target. In Sets the target may be lower than
the number of sets on the board; reaching the target wins and locks the board.

## Playing

- States: `ready -> playing <-> paused -> won / lost`. The board is locked after `won` and `lost`.
- The clock starts with the first move. It counts up, or down on levels with a time limit.
- The clock stops when the player pauses or leaves the tab. The board is hidden while paused.
- Undo and redo in every game, except for moves that are final (a submitted guess, a found set).
- Lost: retry the same puzzle for free. After running out of time, "Add time" continues once.

## Score and stars

- The score comes from speed, minus mistakes and tools used. Undo costs nothing.
- A mistake is a broken rule left on the board when the player goes on to another place,
  so passing through "sun" on the way to "moon" is not a mistake. After a final move it counts at once.
- 1 to 3 stars from the score. A win with Auto-solve gives at most 1 star.
- Stars are for collecting; they do not open levels.

## Tools and coins

One bag and one wallet for all games.

| Tool | Does | Price | Drop chance |
|---|---|---|---|
| Hint | makes one correct step from the player's own board, corrects a wrong entry first | 200 | 60% |
| Check | marks entries that make the board impossible to finish, until they are put right; in Sets, cards without a Set | 150 | 25% |
| Add time | 60 more seconds, once per attempt | 250 | 14% |
| Auto-solve | finishes the board | 5000 | 1% |

- First win: 10 coins, boss 50 (instead of 10). Each new star: 5. A perfect chapter of 20 levels gives 540;
  longer chapters give more.
- Bonus stages and bosses drop one tool, on the first win only. Replays pay for new stars only.
- Coins are earned by playing, for now. Selling them for money needs a server-side ledger first,
  because browser data can be edited.
- All numbers live in `packages/puzzle-core/src/game/economy.ts`.

## Data

One JSON object in the browser, `game-center:save`, version 1 (`packages/puzzle-core/src/game/save.ts`):

| Part | Holds |
|---|---|
| `levels` | per level id: stars, score, best time, wins, plays, losses, tools used |
| `ledger` | every coin and tool earned, bought, or used |
| `sessions` | the unfinished level of each game |

- In the browser, no account. The store sits behind an interface, so an account can replace it.
- Ready to sync: level results merge by best result; coins and tools are a ledger of entries with
  unique ids, and the balance is calculated from it. Rewards have fixed ids, so nothing pays twice.

## Sandbox

- `/sandbox`, also in production, opened with a cheat code on the home page.
  It is a secret door, not security: the code can be found in the site's files.
- The sandbox never touches progress, coins, or tools.

## Screens

| Route | Screen |
|---|---|
| `/` | home; the cheat code works here |
| `/games/<id>` | level map, or the old screen of a game not yet on the engine |
| `/games/<id>/<level>` | play one level; a locked level says so |
| `/sandbox` | developer tools |

- Phone first: status on top, board in the middle, tools at the bottom.
- Text: short, plain, at least 12 px (sentences 16 px), contrast at least 4.5:1. Buttons are verbs.
  One word per thing: *entry* is what the player fills in, *tool* what they spend, *try* one attempt.
- English first, all text through the message files, ready for more languages.

## Contract check

The contract in `packages/puzzle-core/src/game/contract.ts` against every game:

| Game | Board (plain JSON) | Move | Final moves | Lost | Level rule |
|---|---|---|---|---|---|
| Mambo | cell values | set a cell | none | time | time limit |
| Kings | cell marks | set a cell | none | time | time limit |
| Shikaku | rectangles | add or remove a rectangle | none | time | time limit |
| Sets | picked cards, found Sets, wrong tries | tap a card | every third card | time | target |
| Arukone | path as a list of cells | replace the path after a drag | none | time | time limit |
| Tower | submitted rows, current row | set a slot, submit | submit | attempts | attempts |

## Order of work

From easy to hard to build: Mambo (chapter 1 is done), Sets, Tower, Kings, Shikaku, Arukone. A game keeps its old screen
until its turn.

Every game goes through the same steps. The owner decides at steps 2, 4, and 7:

1. Review the core game: its rules, and what the present generator really makes, measured.
2. Agree on the rules, the ways of thinking from light to heavy, and the plan of chapter 1.
3. Build it on the engine: rules, bot, levels.
4. Agree on the board: taps, errors, and what each tool does.
5. Build the board.
6. Add the How to play pages.
7. The owner plays it on a phone and approves the difficulty and the times.
8. Art images, then the next chapters.
