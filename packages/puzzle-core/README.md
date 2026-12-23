# @game-center/puzzle-core

Shared pure logic: no React, no Next.js, no other package. The exact signatures and options are
in the comments of each file.

| Import | For |
|---|---|
| `/game` | the shared engine: rules contract, session, score, coins and tools, save data |
| `/generator` | `createParamsProvider`, `createPuzzleGenerator`: puzzles by level number or tier |
| `/rng` | `mkRng` and other seeded randomness: the same seed gives the same puzzle |
| `/difficulty` | the wave of difficulty over level numbers, tiers, `clamp`, `lerp` |
| `/backtracking` | `backtrack`, `countSolutions` |
| `/grid` | search, flood fill, regions, distances, neighbours |
| `/cell` | cell and gap coordinates and their keys |
| `/constraints`, `/validation` | checks of rows, columns, edges, and groups |
| `/combinations` | pairs, triples, permutations |
| `/metrics` | size and shape measures of regions |
| `/formatting` | time, score, and number texts |
| `/types` | shared types |

The package root re-exports everything except `/game`, `/generator`, `/cell`, and `/types`.

```ts
import { mkRng, seedFromLevel, shuffle } from "@game-center/puzzle-core";

const rng = mkRng(seedFromLevel(5));
const cards = shuffle([1, 2, 3], rng); // always the same order for level 5
```

## Watch out

- Always pass `rng` to `shuffle`: without it the result is random every time.
- `formatTime` here takes seconds. The one in `@game-center/ui/tokens` takes milliseconds.
- Level difficulty from `/difficulty` is a formula over the level number. Games on the shared
  engine use a fixed catalogue rated by a bot instead: [DESIGN.md](../../docs/DESIGN.md#difficulty).

Tests: `pnpm exec vitest run packages/puzzle-core`
