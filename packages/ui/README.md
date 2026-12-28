# @game-center/ui

Shared screen parts, hooks, and styles. It may import only `@game-center/puzzle-core`.

| Import | For |
|---|---|
| `/game` | player screens of the shared engine: `LevelMap`, `PlayScreen`, `PlayableGame` |
| `/sandbox` | the shared sandbox screen: `Sandbox` and `SandboxDef`; Generate tries up to 200 seeds, shows the count, and can be stopped; every param can be Any, picked by the seed; Next on the win screen makes another from a new seed |
| `/art/*` | shared 3D images: stars, coin, gift, lock |
| `/components/*` | sandbox panels, layout, charts, grid |
| `/hooks/*` | state of the sandbox screens and of games not yet on the engine |
| `/tokens`, `/theme/*` | colours, sizes, `formatTime` (milliseconds) |
| `/cn` | merge Tailwind classes |

Design tokens and classes such as `play-button` are in `src/styles.css`.

## Player screens

A game passes one `PlayableGame` object; see `games/orbit/src/play.tsx`. Texts of the screens are
in `src/game/i18n.ts`. Progress goes through `src/game/store.ts` only.

## Grid

`GridWrapper` draws the board and reports pointer events; `useGrid` turns them into a selection.
Neither knows game rules. Try every mode at `/sandbox/grid`.

```tsx
const grid = useGrid({ rows: 6, cols: 6 }, "rect");

<GridWrapper
  rows={6}
  cols={6}
  cellSize={48}
  dragMode="rect"
  onPointerDown={(coord) => grid.processCellInteraction(coord, coord)}
  onDrag={(p) => p.mode === "rect" && grid.processCellInteraction(p.currentCoord, p.startCoord)}
  onDragEnd={grid.persistRectSelection}
  renderCell={({ coord, cellSize }) => <GridCell coord={coord} cellSize={cellSize} />}
/>;
```

| Mode | Selects |
|---|---|
| `none` | nothing; display only |
| `cell` | one cell |
| `rect` | a rectangle; call `persistRectSelection()` at the end of the drag |
| `line` | a straight line from the start of the drag |
| `paint` / `erase` | adds / removes every visited cell |
| `pathForward` | a path that cannot go back |
| `pathBacktracable` | a path; going back shortens it |
| `swap` | paths between fixed pairs, set with `initSwapPaths()`, drawn by `SwapPathOverlay` |

Coordinates start at the top left: `x` is the column, `y` the row, and the key is `"x-y"`.
Orbit's validation is the exception: it stores the row in `x`.

## Player choices

- `@game-center/ui/user`: the guest code and the player's own choices, apart from the save (`useUser`, `setPatterns`).
- `@game-center/ui/components/ui/Motif`: `usePatterns()` and `<Motif index>`, a shape per color. A board that tells
  things apart by color draws it only when `usePatterns()` is true.
