# Game Center

Logic puzzle games for the browser. A pnpm workspace: one Next.js app and one package per game.

| Game | Goal | State |
|---|---|---|
| Orbit | Fill the grid with suns and moons, never three in a row | level map, 1 chapter |
| Kings | Place one king in every row, column, and region | level map |
| Shikaku | Divide the grid into rectangles that match their number | level map |
| Trio | Find three cards that are all the same or all different in every feature | level map |
| [Trail](games/trail/README.md) | Draw one line through every cell, passing the numbers in order | level map |
| [Sudoku](games/sudoku/README.md) | Every row, column, and box holds each number once | level map, chapter 1 |
| [Connect Pipe](games/pipes/README.md) | Turn the pipes until the water reaches every one | level map, chapter 1 |
| Tower | Find the hidden colors from the clues | level map |

All games run on the shared engine ([order of work](docs/DESIGN.md#order-of-work)).

## Start

Needs Node 22.22.2 or newer and the pnpm version in `package.json`.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

All commands: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#commands).

## Documents

| File | Answers |
|---|---|
| [docs/PRD.md](docs/PRD.md) | What do we build, for whom, and what not? |
| [docs/DESIGN.md](docs/DESIGN.md) | How do games play: levels, score, tools, coins, saving? |
| `games/<id>/README.md` | One game in full, with screenshots: [Orbit](games/orbit/README.md), [Trio](games/trio/README.md), [Tower](games/tower/README.md), [Kings](games/kings/README.md), [Shikaku](games/shikaku/README.md) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Where does code go, what may import what, how do I add a game? |
| [packages/puzzle-core/README.md](packages/puzzle-core/README.md) | Which shared logic exists? |
| [packages/ui/README.md](packages/ui/README.md) | Which shared screen parts and hooks exist? |
| [CHANGELOG.md](CHANGELOG.md) | What changed? |
| [AGENTS.md](AGENTS.md) | Rules for AI assistants |

## License

MIT
