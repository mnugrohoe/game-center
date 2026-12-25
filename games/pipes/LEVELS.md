# Picking levels for Connect Pipe

A guide for an agent that makes or changes levels. The rules of the game are in [README.md](README.md), what all games
share in [docs/DESIGN.md](../../docs/DESIGN.md) ("Levels", "Difficulty").

## Before you start

- The owner decides the plan of a chapter. Propose it and wait; do not build a chapter on your own.
- Main levels use plain pieces only. Portals and bridges are in the sandbox until the owner moves them into levels.
- A released level may be made again, but its id is its place (`pipes-001`, ...) and must not move.

## What a level must be

- Finished by the bot without a guess, and so with one solution (`src/lib/reason.ts`).
- Not solved at the start, with at least half of the pieces turned away (`src/lib/boards.ts`).
- At most 7 across, so that a cell stays about 45 px on a 360 px phone. 9 high is the most the sandbox offers.
- Never the same board twice.

## What makes it hard

In this order:

1. **The hardest way of thinking it needs**: border and beside, dead ends, no loops, cut off. A chapter brings in one
   new way at a time.
2. **How often that way is needed.** Read the steps of the bot (`ratePipes`), not only the effort: a large board of
   easy steps has a high effort and is still easy, only long.
3. **Size.** It mostly adds time.

The grade comes from the effort and the three numbers `grades` in `src/play.tsx` (45, 80, 130). They are drafts until
the owner has played. Do not move them to make one level look right.

## The shape of a chapter

10 to 24 levels, never as long as the chapter before. Start easy, rise in waves, one relaxed bonus level in the middle,
harder after it, and a boss last with a time limit of 1.75 times the estimated time. The next chapter starts easier than
that boss. `apps/hub/lib/chapters.test.ts` checks most of this.

## Portals and bridges, when they reach levels

- Bring in one at a time, with its own page in the guide, and first on a small board.
- Straight bridges before bent ones: a straight one cannot be turned, so it only teaches that the water passes over.
- The bot has no way of thinking of its own for them. Before rating levels with them, check in the sandbox that the
  grades still say how hard they feel.
- A level with portals needs the dashed edge to be explained; a player cannot guess it.
- Check how many seeds give a board: the more extras, the more seeds the bot cannot finish.

## Building

1. Add a plan to `PLANS` in `src/lib/levels.build.test.ts`: size, hardest way, and `at` (0 lightest, 1 heaviest).
2. `BUILD_LEVELS=1 pnpm exec vitest run games/pipes/src/lib/levels.build.test.ts` appends the chapter.
3. Name the chapter in `src/play.tsx`, update the table in README.md, and run the tests.
4. Play the first, middle, and boss level on a phone width before handing them to the owner.
