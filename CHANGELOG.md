# Changelog

## Unreleased

- Splash: the new color floods the area from the tapped cell, easing out; other changes of color fade. The borders
  between paints are softer.
- Every sandbox param can be set to Any, and the screen lists what each seed picked. The win screen of a sandbox puzzle
  has a Next button for another puzzle of the same params.
- A Settings page: your guest code and color patterns. The color signs of Tower now show only with color patterns on;
  Kings, Trio, Sudoku, and Connect Pipe gain such marks.
- Sandbox: Splash, a draft game of pouring paint until the board is one color.
- New game: Connect Pipe, with a first chapter of 20 levels from 4×4 to 7×8. Tap to turn, hold to lock; every board
  has one solution and needs no guess.
- The Sudoku sandbox plays eight more variants: Non-consecutive, Greater or less, Clone, Between line, Zipper line,
  Region sum line, Entropic line, and Modular line (51 ways of thinking in all), and has a Fog switch. The variant is
  picked from a list.
- Sudoku lights the corner and center marks of the picked cell's digit.
- Every sandbox has a Back to game link.
- Trail's line is drawn from number 1, as in the swap board mode, and ramps from the color of number 1 to the color of
  the last number. A hint goes on from the end of the line.
- The clock starts as soon as a board is shown, not with the first move.
- A board now waits 2 minutes without a touch, not 5 seconds, before its pieces stir.
- The win screen has a small Show board link: the final board, and the board before the last move.
- Levels are no longer frozen once released; ids keep their place, so opened levels stay open, and an unfinished try on
  a changed puzzle starts over.
- Every sandbox can ask for a tier, Easy to Super hard, shows the tier of what it made, counts the seeds it tries, and
  can be stopped. A level with no clock no longer shows the Add time tool.
- The Sudoku sandbox plays twelve more variants: Anti-knight, Anti-king, Kropki, XV, Odd and even, Arrow, German
  whisper, Renban, Palindrome, Sandwich, Little killer, and Skyscraper (43 ways of thinking in all). It can ask for a
  tier, and a seed gives the same puzzle again.
- Sudoku can make Jigsaw, Diagonal, Thermo, and Killer puzzles, and two mixes of them, with four more ways of thinking
  (33 in all). A guide for picking levels by variant, size, and grade is in `games/sudoku/LEVELS.md`.
- New game: Sudoku, with a first chapter of 20 levels from 4×4 to 9×9, a tool pad with corner marks, center marks, colors, and picking several cells, and hints that name the way of
  thinking. It knows 29 techniques and never asks for a guess.

## 0.7.0 · 2026-12-24

### Added
- About 100 levels in every game: five more chapters each, of 10 to 24 levels, with their own names.
- Every level shows how hard it is before it is opened: easy, normal, hard, or super hard, each with its own color and
  shape, and the map and play screen take on its mood.
- A map layout of its own for every game.
- Tower: the pegs, slots, and Guess button on one middle line, small clue pins, and a copy sign on every floor.
- Orbit: a flat sun and moon on the board.

## 0.6.0 · 2026-12-24

### Added
- Trail on the shared engine: a first chapter of 20 levels that need no guessing, a new board to drag or tap a line on,
  a guide, and a map among hills.
- Kings has its own place: crowns that are set down on the board, and a map among castle towers.
- Tower has its own place: toy pegs, floors that drop onto the tower on a tray, and a map among building blocks.
- Trio has its own place: toy cards dealt onto a tray, and a map among loose cards.
- Orbit has its own place: a board of toy blocks on a tray, suns and moons that swing in, and a map among planets.
- Each game's pieces stir in their own way when left alone, also on the home page covers.
- Gems, a second and rare currency, from bosses, perfect chapters, and the win streak.
- Play on after a loss for 3 gems, on a new lost screen.
- A win streak with a gift for each new level won in a row.
- Art standard in `docs/DESIGN.md`, "Art", and `pnpm art`, which makes boards, pieces, and icons with three.js.
  The settings per game are drafts, except where a game already uses its images.
- Sets on the shared engine: level map, a first chapter of 20 levels, a new board, tools, and a guide with pictures.
- Tower on the shared engine: a first chapter of 20 levels, a new board, a guide, and one extra guess as a tool.
- Kings on the shared engine: a first chapter of 20 levels that need no guessing, a new board with swiping, and a guide.
- Shikaku: rules, bot, and a first chapter of 20 levels up to 10×12 that need no guessing, made by laying rectangles
  instead of cutting the board with straight lines.
- A page per game with screenshots, rules, every level, the board, and the tools: `games/<id>/README.md`.

### Removed
- The old screens of all six games, and the shared parts only they used.

### Changed
- The win screen is a framed panel with the level sign, a close button, stars, a score plate, the best time, the way
  to the next tool, and Retry and Next side by side.
- A new level slides in, the win screen follows the board without an empty screen, and the device's back button leaves
  a level for its map.
- Animations use Motion: every game's pieces move their own way on a win, Shikaku blocks spring in and shrink away,
  and the cards on home are dealt in.
- Home shows cover cards with the 3D art, progress, and stars.
- A win fills the screen: rays, the game's own pieces, stars that drop in, praise, and a score that counts up.
- Shikaku has a garden theme on its map and play screen.
- The sandbox is one screen for all six games: editable params with tier presets, a bot
  report, and the player's board with unlimited tools. The old generator and solver screens are gone.
- Shikaku is played on the shared engine: a level map with chapter 1 (20 levels, one solution each), drag to draw,
  tap to remove, hints with a reason, and a guide.
- Mambo is now called Orbit and Sets is now called Trio; three matching cards are a trio. Old addresses forward.
  Progress in these two games starts over, because it was saved under the old names.
- Difficulty tiers in the sandbox: names that fit each game, lucide icons, and the card color of
  the game. The puzzles are the same.
- Arukone is now called Trail, its original name belonging to a puzzle that connects pairs. The old address forwards.
- The rules shown for Sets, Tower, Kings, and Trail match what the games do.
- The card colors of Sets are a triad of orange, green, and purple, so that color-blind players can tell them apart.
- Entries marked by Check stay marked until they are put right.
- A rule broken by a final move counts as a mistake at once.
- Mambo chapter 1 is made again, before its first release: it now teaches neighbours, counting, and whole lines one
  after the other. The boss gives less time. An unfinished level from before has to be restarted.
- Mambo levels may have several solutions; the bot and Hint can handle a free choice. Auto-solve shows one finished board.
- How to play is a guide with pictures, one rule per page. Every game fills in its own pages.
- Mambo's board: a fixed cell shakes when tapped, too many of one symbol turns red before the line is full, and Hint
  marks the cells that explain it.

## 0.5.0 · 2026-12-23

### Added
- One look for all player screens, "fun and relaxing": described in `docs/DESIGN.md`, "Look".
- New home page with all six games and a button that continues where the player stopped.
- Winning a level lets the board hop and the sun rise. Off when the device asks for less motion.
- A warning when progress cannot be saved.
- antislop skills in `.agents/skills` and the first audit in `anti-slop/`.

### Changed
- A new level slides in, the win screen follows the board without an empty screen, and the device's back button leaves
  a level for its map.
- Animations use Motion: every game's pieces move their own way on a win, Shikaku blocks spring in and shrink away,
  and the cards on home are dealt in.
- `/games` leads to the home page. Game descriptions and rules are in short English.
- Two fonts on player screens instead of six.

### Fixed
- Error on opening Kings, Shikaku, Sets, Arukone, and Tower: the first random seed differed between server and browser.
- Hand cursor on boards, a `main` landmark on every page, and titles for the sandbox pages.

## 0.4.0 · 2026-12-23

### Added
- Shared game engine: clock, pause, undo and redo, time limits, score and stars, coins, tools,
  and progress saved in the browser. Decisions are in `docs/DESIGN.md`.
- Mambo has a level map and a phone-first play screen, with a first chapter of 20 fixed levels
  rated by a solver bot, a bonus stage, and a timed boss. Chapters can have any length.
- `/sandbox` with the generators and solvers, opened with a cheat code on the home page.

### Changed
- A new level slides in, the win screen follows the board without an empty screen, and the device's back button leaves
  a level for its map.
- Animations use Motion: every game's pieces move their own way on a win, Shikaku blocks spring in and shrink away,
  and the cards on home are dealt in.
- `/games/mambo` is now the level map. The old screen is at `/sandbox/mambo`.
- `/debug/*` moved to `/sandbox/*`.
- Mambo, the home page, and the game library use short English texts of at least 12 px.
- Documents follow the project standard: new `docs/PRD.md` and `docs/DESIGN.md`, README and the
  package READMEs rewritten from the code. The old algorithm guide, `useGameBoard.md`, and
  `grid.example.md` were merged into the package READMEs.

## 0.3.0 · 2026-12-23

### Changed
- A new level slides in, the win screen follows the board without an empty screen, and the device's back button leaves
  a level for its map.
- Animations use Motion: every game's pieces move their own way on a win, Shikaku blocks spring in and shrink away,
  and the cards on home are dealt in.
- Dependencies updated: Next.js 16.5, React 19.3, Vitest 5, jsdom 31, TypeScript 7.
  `tsc` is TypeScript 7 (`@typescript/native`); the `typescript` name stays on the 6.0 API
  because `typescript-eslint` does not support 7 yet.
- Icons come from `lucide-react` instead of `react-icons`.
- pnpm is pinned with `packageManager`; Node 22.22.2 or newer is required.
- ESLint enforces the standard `react/jsx-key` rule. ESLint stays on 9 until the React
  plugins of `eslint-config-next` support 10.

### Fixed
- Arukone: the solver returned no path for a puzzle with only clue 1.
- Tests that expected impossible solver results or an old `colorId` shape.

## 0.2.0 · 2026-12-23

### Changed
- A new level slides in, the win screen follows the board without an empty screen, and the device's back button leaves
  a level for its map.
- Animations use Motion: every game's pieces move their own way on a win, Shikaku blocks spring in and shrink away,
  and the cards on home are dealt in.
- The repository is a pnpm workspace: `apps/hub`, one package per game in `games/`,
  `packages/ui`, and `packages/puzzle-core`. Routes are unchanged.
- The `set` game folder is now `sets`, like its route and id.

### Added
- `scripts/check-structure.mjs` (`pnpm check`), package boundary lint rules, and CI.
- `AGENTS.md` and `docs/ARCHITECTURE.md`.

### Fixed
- `Shape.tsx` had a different letter case than its imports, which fails on Linux.
