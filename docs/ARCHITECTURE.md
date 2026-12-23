# Architecture

One repository, one hub app, one package per game.

```
apps/hub/              Next.js app: routes, game registry, fonts. No game rules.
games/<id>/            @game-center/<id>: one independent game
  src/meta.ts          name, description, rules, icon; version from package.json
  src/screen.tsx       the game screen
  src/lib/             rules, solver, generator (pure) and their tests
  src/components/      board and other parts of this game
  src/hooks/           state of this game
packages/ui/           shared screen parts, hooks, theme, design system CSS
packages/puzzle-core/  shared pure logic: RNG, grid, backtracking, difficulty
scripts/               check-structure.mjs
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
3. Add the meta to `apps/hub/lib/games.ts`.
4. Add `apps/hub/app/games/<id>/page.tsx` (re-export of the screen) and `layout.tsx` (page title).
5. `pnpm install`, then `pnpm check`.

## Deployment

The app lives in `apps/hub`. On Vercel, set the project's Root Directory to `apps/hub`.
