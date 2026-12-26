# Product requirements

Status: draft, written from the owner's decisions of 2026-12-23. Waiting for the owner's approval.

## Problem

The games work as developer tools: generators, solvers, and parameters on one screen. A player
has no levels to go through, no progress, and no reason to come back.

## Users

| User | Needs |
|---|---|
| Player, mostly on a phone | open a game and play the next level at once; progress is kept |
| Owner and developers | generate, solve, and inspect puzzles without touching a player's progress |

## First version

- [x] One shared game engine with a level map, score, stars, tools, and coins
- [x] Progress saved in the browser, ready to move to an account
- [x] Settings page with a guest code and color patterns
- [x] Sandbox behind a cheat code
- [x] Orbit with a first chapter
- [ ] Orbit played and approved by the owner
- [x] Trio with a first chapter
- [ ] Trio played and approved by the owner
- [x] Tower with a first chapter
- [ ] Tower played and approved by the owner
- [x] Kings with a first chapter
- [ ] Kings played and approved by the owner
- [x] Shikaku with a first chapter
- [ ] Shikaku played and approved by the owner
- [x] Trail with a first chapter
- [ ] Trail played and approved by the owner
- [x] Sudoku with a first chapter
- [x] Sudoku variants (Jigsaw, Diagonal, Thermo, Killer) and a guide to picking levels
- [ ] Sudoku played and approved by the owner
- [x] Twelve more Sudoku variants, playable in the sandbox with tier and seed
- [ ] Sudoku's other chapters: on hold until a new way of generating main levels is decided ([games/sudoku/LEVELS.md](../games/sudoku/LEVELS.md))
- [x] Connect Pipe with a first chapter
- [ ] Connect Pipe played and approved by the owner
- [x] Splash, a draft in the sandbox only: pour paint until the board is one color
- [ ] Splash approved by the owner and given levels
- [x] About 100 levels in each of the first six games

How each of these works: [DESIGN.md](DESIGN.md).

## Not in this version

- Accounts and sync between devices; only the preparation for it
- Selling coins for real money
- Lives, or waiting before playing again
- Auto-solve for players, except as a very rare tool
- Languages other than English; the texts are ready for them

## Ideas for later

Not planned, kept from the first README:

- Games: Flow Free, Sliding Puzzle, Nonogram, Sokoban, Maze, Unblock Me
- Daily challenges, leaderboards, replays, multiplayer
- AI-generated puzzles, benchmark charts of the solvers

## Open questions

- When do accounts come, and with which sign-in?
- Player data (attempts, time, tools used) stays in the browser. How may it be collected to correct
  the difficulty?
- The home page announced Water Sort. Does it stay planned?
- The repository has no `LICENSE` file, while the README has always said MIT. Which one is right?
