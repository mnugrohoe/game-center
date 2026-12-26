# Architecture

One repository, one hub app, one package per game.

```
apps/hub/              Next.js app: routes, game registry, fonts. No game rules.
games/<id>/            @game-center/<id>: one independent game
  src/meta.ts          name, description, rules, icon; version from package.json
  src/screen.tsx       the game screen
  src/lib/             rules, solver, generator (pure) and their tests
  src/components/      board and other parts of this game
packages/ui/           shared screen parts, hooks, theme, design system CSS
  src/game/            player screens of the shared engine: level map, play screen, saving
packages/puzzle-core/  shared pure logic: RNG, grid, backtracking, difficulty
  src/game/            the shared engine: session, score, coins, tools, save data
scripts/               check-structure.mjs
  art/                 makes the images with three.js: kit (standard), parts (shapes), games (settings)
```

## Dependency direction

```
apps/hub  ->  games/*  ->  packages/ui  ->  packages/puzzle-core
```

- A game never imports another game or the hub.
- `lib/` and `types/` of a game take logic only from `puzzle-core`, never from `ui`.
- `puzzle-core` has no React, Next, or other package.
- Each package declares what it imports in its own `package.json`.

`pnpm lint` and `pnpm check` enforce these rules.

## Shared game engine

How games play is decided in [DESIGN.md](DESIGN.md). A game joins the engine with:

- `src/lib/rules.ts`: a `GameRules` object (`@game-center/puzzle-core/game`), pure and tested.
- `src/lib/levels.json`: the levels, one list per chapter of any length. They may be made again; ids follow the position.
- `src/play.tsx`: a `PlayableGame` (`@game-center/ui/game`) with the board component and texts.
- `src/lib/sandbox.ts`: params, presets (the tiers), the generator that builds the levels, and the bot report, pure and
  tested. `src/sandbox.tsx` hands them to the shared `Sandbox` screen (`@game-center/ui/sandbox`), at `/sandbox/<id>`.

Every game has joined. To add a chapter: add a plan in `levels.build.test.ts` (`planChapter`), run it with
`BUILD_LEVELS=1`, then add its name to `play.tsx`.
No chapter is frozen: take it out of `levels.json` and build it again. A saved try keeps a mark of its puzzle and is
not resumed on another one (tries saved before the mark existed are resumed). `apps/hub/lib/chapters.test.ts` checks what all games' chapters share.

Each `SandboxDef` gives `effort`, the same number its levels store; the shared screen turns it into the tier with the
game's `grades`, so a game writes no tier code of its own.

Only the player screens may import `@game-center/ui/game`; `pnpm check` fails otherwise,
so the sandbox cannot touch a player's progress. It plays through `@game-center/ui/sandbox`, in free play: nothing is
read into the try or saved, and `LevelRules.unlimited` lets Add time be used again.

## Motion

`apps/hub/app/layout.tsx` wraps everything in `MotionRoot` (`@game-center/ui/components/ui/MotionRoot`): `LazyMotion`
with `domAnimation` in strict mode, and `reducedMotion="user"`. Import `* as m from "motion/react-m"`, never `motion`.
Opacity still animates for those who ask for less motion, so a delayed entrance checks `useReducedMotion` too.

## Art

`pnpm art <game>` writes a game's WebP files to `games/<id>/src/art` (`shared` to `packages/ui/src/art`). `src/art.ts`
(export `./art`) lists the cover and the pieces that fly on a win. A `PlayableGame` takes them as `art`, and a `theme`
(`plots`, `shape`, `won`) when its map and play screen have their own place. Colours of a game are CSS variables under `[data-game]` in
`packages/ui/src/styles.css`.

`three` is a dev dependency of the root and is used only in `scripts/art/`. The standard is in [DESIGN.md](DESIGN.md), "Art".

- `pnpm art` renders all games to `scripts/art/preview.html` (not in git) with a sample board per game.
- `pnpm art <id>` writes the WebP files of one game to `games/<id>/src/art/`; `shared` goes to `packages/ui/src/art/`.
- Needs Edge or Chrome; set `BROWSER_PATH` if it is not found. Not part of the build or CI.

## Monitoring

`pnpm check` prints every package with its path, version, source files, and test files,
and fails when a game is incomplete or not registered in the hub. It needs no install.

## Commands

| Command | Does |
|---|---|
| `pnpm dev` | hub on the development server |
| `pnpm test` | all tests |
| `pnpm --filter @game-center/kings test` | tests of one game |
| `pnpm check` / `pnpm lint` / `pnpm typecheck` / `pnpm build` | the same checks as CI |

## Add a game

The folder name, package suffix, `meta.id`, and route are the same word.

1. Create `games/<id>/` with `package.json` (copy from another game) and `src/index.ts`, `src/meta.ts`, `src/screen.tsx`.
2. Add `"@game-center/<id>": "workspace:*"` to `apps/hub/package.json`.
3. Add the meta and the accent colour to `apps/hub/lib/games.ts`; the colour itself is a `--color-game-<id>` token.
4. Add `apps/hub/app/games/<id>/page.tsx` (re-export of the screen) and `layout.tsx` (page title).
5. `pnpm install`, then `pnpm check`.

### Drafts

A new idea for a game starts as a draft: its package has `src/sandbox.tsx` and no `src/screen.tsx`, its only route is
`/sandbox/<id>`, and it is listed in `drafts` in `apps/hub/lib/games.ts` (no levels, not on the home page). It becomes a
game by the steps above.

## Deployment

The app lives in `apps/hub`. On Vercel, set the project's Root Directory to `apps/hub`.

Pushing `master` deploys by itself. Pushing `claude` does not (`apps/hub/vercel.json`, `git.deploymentEnabled`): a preview
of it is made only when the owner asks, from the pushed commit, as a preview deployment in Vercel.
