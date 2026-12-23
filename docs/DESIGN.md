# Design

How the games play, what is saved, and which screens there are. Decided with the owner on 2026-12-23.
What we build and why is in [PRD.md](PRD.md); where the code goes is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Principles

- **One engine, many games.** The engine owns the clock, undo, levels, score, tools, coins, and saving.
  A game only supplies its rules, its board component, and its level catalogue.
- **Following the rules is winning.** A puzzle may have several solutions; every one of them wins.
  Nothing compares the player's board with a stored solution.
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

- Motion answers the player: a symbol pops in, the board hops once on a win, then the sun rises. Off when the
  device asks for less motion.
- Colours and motion are tokens in `packages/ui/src/styles.css`. Text has a contrast of at least 4.5:1.
- The old screens keep their look until their game joins the engine.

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
  so passing through "sun" on the way to "moon" is not a mistake.
- 1 to 3 stars from the score. A win with Auto-solve gives at most 1 star.
- Stars are for collecting; they do not open levels.

## Tools and coins

One bag and one wallet for all games.

| Tool | Does | Price | Drop chance |
|---|---|---|---|
| Hint | makes one correct step from the player's own board | 200 | 60% |
| Check | marks entries that make the board impossible to finish | 150 | 25% |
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
| Sets | found sets, wrong tries | submit three cards | every submit | time | target |
| Arukone | path as a list of cells | replace the path after a drag | none | time | time limit |
| Tower | submitted rows, current row | set a slot, submit | submit | attempts | attempts |

## Order of work

Engine, then Mambo with one chapter. The owner plays it first. After that: Kings, Shikaku, Sets,
Arukone, Tower. A game keeps its old screen until its turn.
