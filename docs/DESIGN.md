# Design

How the games play, what is saved, and which screens there are. Decided with the owner on 2026-12-23.
What we build and why is in [PRD.md](PRD.md); where the code goes is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Principles

- **One engine, many games.** The engine owns the clock, undo, levels, score, tools, coins, and saving.
  A game only supplies its rules, its board component, and its level catalogue.
- **Following the rules is winning.** A puzzle may have several solutions; every one of them wins.
  Tower is the exception: finding the one hidden answer is the game.
  Check follows the rules as well: an entry is wrong only when the rules can no longer be met with it. Nothing compares
  the player's board with one stored solution. Auto-solve shows one finished board.
- **Each game may have its own generator.** Only the shape of the resulting level is shared.
- **Players get a level map, developers get a sandbox.** Seeds, parameters, tiers, and free
  generation exist only in the sandbox.

## Look

**Familiar patterns, our own look.** A screen follows the UX pattern players already know from popular games; the art,
the names, and the words are ours.

**A shelf of toy games.** A violet night holds the games; each game brings its own place, and a win is a party. Decided with
the owner on 2026-12-24, after the hubs of Steam and of old social games.
Dials (antislop): ENERGY 3, RHYTHM 2, MOTION 2 while playing and 4 on a win. Calm while thinking: nothing blinks or
hurries the player, and the only loop is the idle one (below), which a touch ends.

| Choice | Reason |
|---|---|
| Dark violet night behind everything | calm for the eyes, and the games' colours stand out on it |
| Sunlight yellow as the accent | yellow means "go here" or "you earned this" |
| A sky and a deep colour per game | the game's card and its win screen; also its map and play screen once it has a theme |
| Fredoka for titles, Nunito for the rest | round letters feel friendly; Nunito stays readable when small |
| Solid lower edge on buttons, which sink when pressed | they feel like pieces of a toy |
| The game's own 3D pieces | they are the covers on the home page and what flies on a win |

- The tokens below live in `packages/ui/src/styles.css`. Use the token, never a loose hex value or time.

### Colours

| Token | Value | Use |
|---|---|---|
| `night` | `#14122b` | page background; text on light colours |
| `dusk` | `#3a2c63` | dialogs, tool buttons, upper end of the sky |
| `dawn` | `#f0957a` | warnings, the top of an unthemed map |
| `sunlight` | `#ffc54a` | main button, stars, the current level |
| `moonlight` | `#9ccbff` | moon, tool icons, focus ring, hint |
| `tray` | `#211d42` | the tray a board lies in |
| `tile` | `#65539f` | an open cell on a tray |
| `mist` | `#f4effc` | main text |
| `haze` | `#c0b5e0` | secondary text, quiet buttons |
| `amber-edge` | `#b9741a` | lower edge of the main button |
| `ribbon` | `#c22f45` | the close button of the win panel |
| red 400 (Tailwind) | | a wrong entry, always with a border or a word |
| red 700 (Tailwind) | | a wrong rectangle in Shikaku, under a light number; a wrong king or cross in Kings; a wrong number in Trail; a wrong lock in Connect Pipe |

Game accents: Orbit `#ffc54a`, Kings `#f7a8c4`, Shikaku `#8fe0c2`, Trio `#c9a7ff`, Trail `#ffa78a`, Tower `#9ccbff`, Sudoku `#c5e384`, Connect Pipe `#6fe0e8`. Sudoku's board also uses `game-sudoku-soft` `#dcefb4` (the row,
column, and box of the picked cell) and `game-sudoku-ink` `#2b3a8f` (the player's numbers).

| Game | `theme-sky` | `theme-deep` |
|---|---|---|
| Orbit | `#343891` | `#141747` |
| Shikaku | `#14503b` | `#0f352a` |
| Kings | `#7d2b59` | `#3d122f` |
| Trio | `#523896` | `#261850` |
| Tower | `#1b4d7b` | `#102c4c` |
| Trail | `#763521` | `#451b10` |
| Sudoku | `#3d4a6b` | `#1c2440` |
| Connect Pipe | `#125a63` | `#08333a` |

Set them with `data-game`; without it the two are `dusk` and `night`.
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
| Orbit: a sun or moon arrives | `orbit-in` | 350 ms, it swings in on its path |
| Trio: the cards are dealt | `deal` | 300 ms each, 40 ms apart |
| Tower: a new floor | `drop` | 350 ms, it falls onto the tower |
| Kings: a king is placed | `crown` | 300 ms, the crown is set down |
| Connect Pipe: a piece turns | | 200 ms, a quarter turn clockwise |
| Splash: paint is poured | `splash` | the new color floods the area from the tapped cell, breadth first, in 24 steps at most over 500 ms, easing out; 150 ms each |
| Splash: undo, redo, Hint, Auto-solve, Retry | `splash-fade` | 300 ms, the old colors fade |
| Connect Pipe: water fills | `flow`, `soak` | 120 ms a piece, nearest to the source first, from 180 ms after the tap |
| Trail: a link is drawn | `trace` | 150 ms, the line swells to its width |
| dialog opens | `appear` | 350 ms |
| win: the board | `hop` | 450 ms, from one corner to the other |
| win: the screen | `win` | 250 ms, after 450 ms; the board stays in view until then |
| win: pieces move | spring or ease (Motion) | from 0.5 s; 10, 18, or 30 pieces for 1, 2, or 3 stars |
| win: rays turn once | `rays` | 2400 ms, three stars only |
| win: each star | spring (Motion) | from 0.6 s, 0.15 s apart |
| a level opens | spring (Motion) | the board slides in from the right |
| idle | `idle-<game>` | 3.6 s waves, after 2 minutes without a touch; the first tap stops it. Home covers always |
| win: the praise | `ribbon` | 300 ms, at 900 ms |
| win: the score counts up | | 900 ms, from 600 ms |

Motion answers the player, and the cards on home are dealt in once; nothing loops, and nothing blocks the next tap. When the device asks for less
motion, everything appears at once.
The win screen follows the layout players know from level games: a striped frame in the game's colour around a light
panel; the level on a sign on top; a close button (to the map) on the corner; three stars in an arc; the praise; the
score on a plate; the time and the best time; the game's cover where a mascot would stand, with the coins, the way to
the next tool, and a gift; then Retry and Next side by side. Only real values: there is no leaderboard without accounts.

A tap on the win screen ends the celebration; its buttons work from the first frame. Praise: "Well done!", "Great!",
"Perfect!" for 1, 2, and 3 stars. Small effects for routine moves, big ones only for a win.

Each game moves its pieces its own way when a level is won:

| Game | Pieces |
|---|---|
| Shikaku | blocks fall from above and bounce |
| Orbit | suns and moons swing out along a curve |
| Kings | crowns come down slowly, swaying |
| Trio | cards turn over as they fly |
| Tower | pegs rise from below, one after another |
| Trail | beads burst out |
| Connect Pipe | drops rise |

CSS does the one-off effects that need no state (`pop`, `hop`, `shake`, `rays`). Motion (`motion/react`) does what CSS
cannot: springs, per-game paths, and leaving animations. Also with Motion: a removed Shikaku block shrinks away, and the
cards on home are dealt in one after another. Their covers lean when pressed (CSS).

Back from a level, by the button, the device, or Escape, also on the win and lost screens, leads to its map, also when the level was opened from home. The next level
takes the place of the last one in the history.

A lost try uses the same frame: the balance on top; what ran out; Play on with its price as the big button (greyed, with
the missing gems, when they are not enough); Retry under it, with a note when that ends the win streak; the close
button to the map. It is seen at once and takes taps and keys after 500 ms, so a tap meant for the board spends nothing. The win streak track sits under the panel, on wins and losses. It is a chain: a numbered step, linked to the next, lit as far as the streak has come, with its gift hanging under it. Nothing flies on a loss, and nothing
claims the player was close.

### Idle

A game is also known by how it rests. When nothing is touched for 2 minutes, its pieces stir, one after the other: Orbit's
suns and moons turn, the Kings realms light up in turn, the Trio cards riffle, the Tower's choice of pegs bounces, the
Shikaku numbers and blocks breathe, the Trail numbers step up in their order, and the Connect Pipe pieces swell in a wave. Each wave is short, with a rest after it. It never runs on a paused or finished
board, and not at all with reduced motion.

## Home and themes

- Home: the game played last as a wide cover with Play or Continue and its progress, then a card per game with its cover,
  level, and stars. Only numbers from the save; no ratings or player counts.
- A themed game sets the shapes beside the path of its map and where its levels stand; layout,
  buttons, and dialogs stay shared. Ornaments never lie on a board or a touch target.

  | Themed | Beside the path | Levels |
  |---|---|---|
  | Shikaku | a garden of plots | square, mint |
  | Orbit | planets | round, moonlight |
  | Trio | loose cards | cards, lilac |
  | Tower | building blocks | square, moonlight |
  | Kings | castle towers | shields, pink |
  | Trail | hills and stones | markers, coral |
  | Connect Pipe | tanks and pipe ends | round |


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
They are chosen when the game joins the engine. The files there now are drafts, except these:

- Orbit: the night tray, blocks in `tile`, lower `dusk` blocks for fixed cells, a `sunlight` sun, a `moonlight` moon,
  and white badges with the link sign, 42% of a cell wide and 24 px at most. A broken link gets a red ring. On the board
  the sun and the moon are flat `lucide` icons (decided by the owner on 2026-12-24); the 3D ones are the cover and what
  flies on a win.
- Trio: cards are one `mist` block stretched as a `border-image`, on a tray. The symbols are matte, without the shine of
  the other pieces, so that their colours match the CSS: a shine turns the dark green grey, and the colour is a rule.
- Tower: round pegs with their sign (red plus, yellow star, green triangle, blue line, purple diamond), an empty slot
  with a rim, a full yellow pin and a white ring as clue. The floors are `dusk` blocks on a tray. The slots, the pegs of
  every floor, and the Guess button share one middle line; the pins are small (12 px), in two rows beside their floor. Left of every floor stands a copy sign: a tap on the floor
  fills the slots with its colors.
- Kings: the crown and the cross on the board are flat `lucide` icons, which read better than 3D pieces on a small cell
  (decided by the owner on 2026-12-24). The regions stay flat CSS colours with thick `night`
  borders, not blocks: a block in every cell would blur where a region ends. The lower edge of a region shows.
- Connect Pipe: a press of 450 ms (or a right click, or the L key) locks a piece; the pipes are flat lines, turned on the screen (a 3D piece would turn its light with it). A pipe with
  water is full `game-pipes`; a dry one is hollow `haze`, so the two differ by more than colour. The source is a square,
  a dead end a knob, a locked pipe is `sunlight` and its cell has a border. The 3D images are the cover and the drops of a win.
- Trail: the line, the numbers, and the walls on the board are flat; `sunlight` walls, `mist` numbers on `dusk` cells.
  The line is 0.6 of a cell wide and ramps from the color of number 1 to the color of the last number (`colorId` of
  their two cells, which are filled with those colors). A wrong line is 0.32 wide, red, and dashed. The 3D images are
  the cover and the beads of a win.

Starting values, to be changed per game: block 0.92 of a cell wide, 0.2 high, corner 0.09; a cell that cannot be
changed is lower (0.08); line radius 0.17.

Names: `icon`, `tray`, `open`, `fixed`, then what it is and which one, with hyphens: `region-3`, `peg-2`,
`link-equal`, `love-orange-solid`.

To make the art of a game:

1. Set the colours and sizes in `settings`; add shapes to `parts.js` only when a second game needs them.
2. Run `pnpm art` and look at the sample board in the preview, on a phone width as well.
3. Run `pnpm art <id>`, commit the images, and write the final choices of the game in this section.

Rules for pieces:

- A board is put together from pieces, never one picture, so every board size works. Blocks and trays stretch
  as a `border-image` with 25% slices: the corners stay, the middle grows.
- Never turn or mirror an image, because the light would turn too.
- Numbers and words stay text on top of a piece, at most 60% of the cell high.
  Only game icons may contain a number or a question mark.
- Selected, hinted, wrong, and pressed are CSS, not separate images.
- A meaning never depends on colour alone once "Color patterns" is on (Settings, off at first, so that the plain look
  stays clean): add a mark, a shape, or a border. Shapes that are part of a game anyway (suns and moons, borders,
  numbers) stay always. What the switch adds (owner 2026-12-25): Tower pegs their sign, Kings regions, Sudoku cell
  colors, Splash paints, and Trio cards a shape per color, and a locked pipe a dot (`components/ui/Motif`).
- A piece must be clear on the smallest cell of the game on a 360 px phone. If not, make it simpler.
- Buttons and tools keep the `lucide` icons.

## Levels

- A winding level map per game, in chapters. Chapters differ in length; no code may assume a
  fixed number. Each chapter has its own name and colour (its name stands on the map, on `mist` with `night` text). Own design and artwork.
- Winning a level opens the next one. Old levels can be replayed. There are no lives.
- Levels are a fixed catalogue in the repository, not generated while playing.
  First goal: about 100 levels per game; the number can grow.
- **A released level may be made again**, for example when a better way of making levels comes. Its id stays, which is
  its place in the game, so what a player has opened stays open. Stars and best times already earned stay too, though
  they were won on the older puzzle. A try left unfinished on the old puzzle starts over.

### After a win

Under the two buttons of the win screen, a small underlined **Show board** link leaves the result for the board, which
cannot be changed. Where the last move can be taken back, two buttons compare **Before** (the last move) with **Final
board**; after Auto-solve, "before" is the player's own board. A submitted guess or a found trio is final, so only the
final board shows. **Back** returns to the result without playing the
celebration again.

### Grades

Every level has a grade, shown before it is opened. It comes from the bot's effort, with three fixed numbers per game
(`grades` in `play.tsx`): fixed, so a level keeps its grade when levels are added.

| Grade | Shape on the map | Colour (Tailwind) | Sky of the map and the play screen |
|---|---|---|---|
| Easy | circle | `green-300` | the game's own |
| Normal | rounded square | `sky-300` | leans to teal `#0a4a47` |
| Hard | hexagon | `orange-300` | leans to brown `#633305` |
| Super hard | burst | `fuchsia-300` | leans to plum `#6b0f3c` |

- A locked level keeps its grade's shape and colour as an edge, with a lock and its number. The current one has a
  `sunlight` ring around it. Boss and bonus signs stand on top of the grade.
- The map takes the sky of the level the player is at; the play screen that of its level, and says the grade under the
  level number.
- Text on every sky keeps 4.5:1.

### Map layouts

| Game | Layout |
|---|---|
| Orbit | wide arcs, a ring around every turn of eight |
| Trio | hands of three cards, the middle one higher; no path |
| Tower | floor on floor straight up, a roof on top; stars beside the floor; no path |
| Kings | castle stairs, up to one side and back |
| Shikaku | plots in rows of three, snaking |
| Trail | a winding trail |
| Sudoku | blocks of nine in a frame, three rows of three, snaking |
| Connect Pipe | two up, then a square turn across, like a pipe run |

A chapter starts a layout anew. `packages/ui/src/game/layout.test.ts` checks that no two levels overlap on a 360 px screen.

### Variant boards

A variant's lines are drawn inside the cells, under the digits and in the color of the cell's text: thermometers and
diagonals faint, cage borders dashed with the sum at the top left of the first cell. Jigsaw shapes use the thick line of
the boxes. A short rule stays above the board (which is narrower by that much, so the pad stays on the screen), so that no hint is needed to learn it, and the guide gets a page
for a variant once a level uses it. Corner marks move in on a board with cages.

Drawings of the clue variants (all shown at `/sandbox/sudoku/boards`): a dot on the line between two cells is white with a
dark rim, or dark; X and V sit on a small light disc; a greater-or-less sign is a dark chevron whose point is at the smaller
cell. A grey circle marks an odd cell, a grey square an even one. Clone shapes are filled cells, grey for one pair and amber
for the other. Lines: German whisper green, renban purple, palindrome grey, region sum blue, entropic orange, modular
teal, zipper violet with a small ring in the middle, between line grey with a circle at each end. An arrow is a grey circle, line, and head. Clues outside the
board are small light numbers beside their row or column, with a small diagonal arrow for little killer. A board with
outside clues gives them room on the left and top, so its cells and digits are smaller.

Fog: a dark cell is slate grey and shows no dot, sign, line, cage, or thermometer. The cells of the givens, one 3×3
patch, and the few drawings needed to get on are clear at the start, and a right digit clears the 3×3 around its cell
(undo brings the fog back). Clues outside the board are never in fog, and a puzzle can always be solved from what is in
sight.

On every Sudoku board, a corner or center mark of the digit that the picked cell holds is lit in the color of equal digits.

## A game's own pad

A game whose board comes with a tall pad sets `ownPad` (Sudoku). The pad holds undo and redo (restart stays in the pause window), and the play
screen around it is compact: time and mistakes on one line each, smaller tools. A 9×9 board with its pad and the tools
fits 360×740.

### Difficulty

Measured like the industry does it:

1. Before release, a bot solves each puzzle the way a person would and adds up the effort of every step.
2. After release, player data corrects the bot: attempts per win, time, and tools used.

Difficulty goes up and down, never in a straight line. Each chapter has its own plan with its own
length: 10 to 24 levels, never the same as the chapter before it, so the boss does not come at a steady beat.
A game has about 100 levels, in six chapters; once it has all six, it shows all four grades. The usual order:

| Part | Role |
|---|---|
| start | easy |
| middle | rises in waves |
| bonus stage | relaxed, gives a tool |
| after it | hard |
| last level | boss: a special rule, such as a time limit |

The next chapter starts easier than the boss before it.

A level is chosen by the thinking it needs, not only by its length: a chapter brings in one new way of thinking at a time.
A puzzle does not need to have only one solution. In Kings, Shikaku, Trail, Sudoku, and Connect Pipe a level never needs a guess, and so has only one. The boss gives 1.75 times the
estimated solving time; in Tower it gives fewer guesses instead.

The rules, ways of thinking, levels, and board of one game are in its own page: [Orbit](../games/orbit/README.md),
[Trio](../games/trio/README.md), [Tower](../games/tower/README.md), [Kings](../games/kings/README.md), [Shikaku](../games/shikaku/README.md), [Trail](../games/trail/README.md),
[Sudoku](../games/sudoku/README.md), [Connect Pipe](../games/pipes/README.md).

### Rules per level

A level can add a time limit, a number of attempts, or a target. Reaching the target wins and
locks the board.

## Playing

- States: `ready -> playing <-> paused -> won / lost`. The board is locked after `won` and `lost`.
- The clock starts as soon as the board is shown, or when the how-to that opens over it is closed. It counts up, or
  down on levels with a time limit.
- A try with no move or tool yet is not saved and does not count as a play, so only looking at a level keeps the
  unfinished try on another.
- The clock stops when the player pauses or leaves the tab. The board is hidden while paused.
- Undo and redo in every game, except for moves that are final (a submitted guess, a found trio).
- Lost: retry the same puzzle for free. Tower mixes the colors with every try, so its answer cannot be learned by heart. After running out of time, "Add time" continues once.
  In a game with a hidden answer, "Show the answer" ends the try for good.

## Score and stars

- The score comes from speed, minus mistakes and tools used. Undo costs nothing.
- A mistake is a broken rule left on the board when the player goes on to another place,
 so passing through "sun" on the way to "moon" is not a mistake. In Shikaku, drawing over the last rectangle or
  removing it is still the same place. In Trail, any drag or tap that takes a line away is still the same place.
  In Connect Pipe it is a locked piece that lies wrong; turning is never one. In Tower it is a guess more than the bot needs. After a final move it counts at once, as does every tap in Splash (`countsAtOnce`).
- 1 to 3 stars from the score. A win with Auto-solve gives at most 1 star.
- Stars are for collecting; they do not open levels.

## Tools, coins, and gems

One bag and one wallet for all games, with two currencies, always shown as coins then gems.

| Currency | Earned | Spent on |
|---|---|---|
| Coins (common) | winning levels and new stars | tools |
| Gems (premium) | see below: rare | playing on after a loss |

- Gems: 3 for a boss on its first win, 3 for a chapter with three stars on every level, and 1 as the last gift of the
  win streak. Play on costs 3.
- **Play on**: after running out of time or guesses, 60 more seconds or one more guess or tap on the same board, as often as
  gems allow. It costs points like the Add time tool. Not after looking at the answer.
- **Win streak**: new levels won in a row, over all games. Gifts per step: Hint, none, Check, none, 1 gem; then the
  track starts again. A loss on a level not yet won ends it; going on with that try keeps it. Replays neither add to it
  nor end it. Starting over in the middle of a try is not a loss.
- What an unbroken chapter of 20 levels adds on top of its coins: 4 Hints and 4 Checks from the streak (1,400 coins at
  shop prices), and 10 gems (4 streak, 3 boss, 3 perfect), or 3 times Play on. In Orbit, Shikaku, Kings, and Trio only
  the boss of the first chapter can be lost, so there the streak hardly ever breaks. The numbers are drafts until the
  owner has played with them.

| Tool | Does | Price | Drop chance |
|---|---|---|---|
| Hint | makes one correct step from the player's own board, corrects a wrong entry first | 200 | 60% |
| Check | marks entries that make the board impossible to finish, until they are put right; in Trio, cards without a trio | 150 | 25% |
| Add time | 60 more seconds, once per attempt; one more guess (in Splash, one more tap) on a level with limited guesses or taps and no clock | 250 | 14% |
| Auto-solve | finishes the board | 5000 | 1% |

A level with no clock and no limit on guesses has no use for Add time: the button is not shown, and the others share the
row. A tool that is only spent, or waits for the try to run, stays and is dimmed.

- First win: 10 coins, boss 50 (instead of 10). Each new star: 5. A perfect chapter of 20 levels gives 540;
  longer chapters give more.
- Bonus stages and bosses drop one tool, on the first win only. Replays pay for new stars only.
- Coins and gems are earned by playing, for now. Selling either for money needs a server-side ledger first,
  because browser data can be edited.
- All numbers live in `packages/puzzle-core/src/game/economy.ts`.

## Data

One JSON object in the browser, `game-center:save`, version 1 (`packages/puzzle-core/src/game/save.ts`):

| Part | Holds |
|---|---|
| `levels` | per level id: stars, score, best time, wins, plays, losses, tools used |
| `ledger` | every coin, gem, and tool earned, bought, or used |
| `streak` | the win streak; missing in older saves |
| `sessions` | the unfinished level of each game |

- In the browser, no account. The store sits behind an interface, so an account can replace it.
- Without a sign-in the player is a guest with a code, `guest` and five characters. `/settings`, opened from the home
  page, shows it and holds the player's own choices ("Color patterns", off at first). Both are kept under
  `game-center:user`, apart from the save (`@game-center/ui/user`). The code is random, not checked against other
  devices.
- Ready to sync: level results merge by best result; coins and tools are a ledger of entries with
  unique ids, and the balance is calculated from it. Rewards have fixed ids, so nothing pays twice.

## Sandbox

- A new idea for a game may go into its sandbox at once (owner 2026-12-25). It reaches the levels only when the owner
  says so.
- `/sandbox`, also in production, opened with a cheat code on the home page.
- Splash is a draft there (`games/splash/README.md`): areas of paint, five paints taken from the tokens above each with
  its own mark that shows only when the player turns on "Color patterns" in Settings, no red, and a board with its own pad.
  It is a secret door, not security: the code can be found in the site's files.
- The sandbox never touches progress, coins, or tools.
- Every game's sandbox has a **Back to game** link to the game's level map, at the right of its title.
- One sandbox screen for every game on the engine: presets fill the params, every param can be changed, and the same
  seed gives the same puzzle. It shows what the bot says about the puzzle, and plays it on the player's board with
  Hint, Check, Add time, and Auto-solve as often as wanted. A param with many named values is a list, not a slider. A tool or param that can do nothing there is not shown. A released level can be loaded to look at it.
- Every param can also be **Any**: each seed tried picks a value from the param's range and step, the same for the same
  seed, and the screen lists what was picked. Setting by hand what was picked, with the same seed, gives the same puzzle.
- The win screen of a sandbox puzzle has Retry and **Next**, which makes a puzzle of the same params from a new random
  seed and shows the count of seeds tried, or that none fits; Back stands under them.
- Every game's sandbox has the same **Tier** param: Any, or one of the four grades a level can have, with that game's own
  limits. With a tier chosen, a seed counts only when its puzzle would be a level of that grade. A small board often has
  nothing above Easy; the screen then says that 200 seeds found nothing.
- A preset is a named set of params of one game's generator. It only fills them, and does not promise a grade. Its name
  is not a way of thinking, and players never see it. Its name follows the
  theme of the game, its icon is a `lucide` icon (`TIER_ICONS` in `packages/ui`), and its colors are shades of the card
  color (`tierShades`). Changing names, icons, or colors never changes a puzzle.

## Screens

| Route | Screen |
|---|---|
| `/` | home; the cheat code works here |
| `/games/<id>` | level map |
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
| Orbit | cell values | set a cell | none | time | time limit |
| Kings | cell marks | mark one or more cells | none | time | time limit |
| Shikaku | rectangles | draw a rectangle, or remove the one tapped | none | time | time limit |
| Trio | picked cards, found trios, wrong tries | tap a card | every third card | time | target |
| Trail | links between cells | links rubbed out and drawn by one drag or tap | none | time | time limit |
| Connect Pipe | openings and lock of every cell | turn or lock a piece | none | time | time limit |
| Splash (draft) | color of every cell, taps used | pour a color on an area | none | attempts | attempts |
| Tower | answer of this try, guesses, current row | set a slot, submit | submit | attempts | attempts |

## Order of work

From easy to hard to build: Orbit, Trio, Tower, Kings, Shikaku, Trail, Sudoku, Connect Pipe. The first six have their six chapters; Sudoku and Connect Pipe have chapter 1.

Every game goes through the same steps. The owner decides at steps 2, 4, and 7:

1. Review the core game: its rules, and what the present generator really makes, measured.
2. Agree on the rules, the ways of thinking from light to heavy, and the plan of chapter 1.
3. Build it on the engine: rules, bot, levels.
4. Agree on the board: taps, errors, and what each tool does.
5. Build the board.
6. Add the How to play pages.
7. The owner plays it on a phone and approves the difficulty and the times.
8. Art images, then the next chapters.
9. Write the summary in `games/<id>/README.md`: screenshots (WebP of a 360 px wide phone, in `games/<id>/ss/`), rules, ways of thinking, every level, the board, the tools.
   Write it when the board and guide are built, and bring it up to date after steps 7 and 8.
