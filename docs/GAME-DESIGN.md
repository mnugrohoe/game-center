# Game design

How every game in this repository works. Decided with the owner on 2026-12-23.
Code structure is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Principles

- **One engine, many games.** The engine owns the clock, undo, levels, score, tools, coins, and saving.
  A game only supplies its rules, its board component, and its level catalogue.
- **Following the rules is winning.** A puzzle may have several solutions; every one of them wins.
  Nothing compares the player's board with a stored solution.
- **Each game may have its own generator.** Only the shape of the resulting level is shared.
- **Players get a level map, developers get a sandbox.** Seeds, parameters, tiers, and free
  generation exist only in the sandbox.

## Levels

- A winding level map per game, in chapters of 20 levels. Own design and artwork.
- Winning a level opens the next one. Old levels can be replayed. There are no lives.
- Levels are a fixed catalogue in the repository, not generated while playing.
  First goal: 100 levels (5 chapters) per game; the number can grow.
- **A released level never changes.** Difficulty corrections apply to new levels only.

### Difficulty

Measured like the industry does it:

1. Before release, a bot solves each puzzle the way a person would and adds up the effort of every step.
2. After release, player data corrects the bot: attempts per win, time, and tools used.

Difficulty goes up and down, never in a straight line. One chapter:

| Levels | Role |
|---|---|
| 1-5 | easy |
| 6-14 | rises in waves |
| 15 | bonus stage: relaxed, gives a tool |
| 16-19 | hard |
| 20 | boss: a special rule, such as a time limit |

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

- First win: 10 coins, boss 50 (instead of 10). Each new star: 5. A perfect chapter gives 540.
- Bonus stages and bosses drop one tool, on the first win only. Replays pay for new stars only.
- Coins are earned by playing, for now. Selling them for money needs a server-side ledger first,
  because browser data can be edited.
- All numbers live in `packages/puzzle-core/src/game/economy.ts`.

## Saving

- In the browser, no account. The store sits behind an interface, so an account can replace it.
- Ready to sync: level results merge by best result; coins and tools are a ledger of entries with
  unique ids, and the balance is calculated from it. Rewards have fixed ids, so nothing pays twice.

## Sandbox

- `/sandbox`, also in production, opened with a cheat code on the home page.
  It is a secret door, not security: the code can be found in the site's files.
- The sandbox never touches progress, coins, or tools.

## Screens and language

- Phone first: status on top, board in the middle, tools at the bottom.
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
