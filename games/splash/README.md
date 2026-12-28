# Splash

A draft: it is in the sandbox only (`/sandbox/splash`), with no levels, map, or place on the home page.

## Rules

Pick a color and tap an area. An area is all cells of one color that touch by a side; only the tapped one changes, and it
joins neighbors of its new color. A thin, half-clear `night` line
(45%) parts the areas: soft, not black (owner 2026-12-29). Win by making the whole board one color within the taps allowed.

Each paint also has a mark. It is off at first; "Color patterns" in Settings turns it on for players who cannot
tell the colors apart.

## Boards

The board starts as one color. Splash after splash is poured over it: a round middle, streaks that end in a knob, and drops.
The first is large and breaks up the color under it, the later ones are smaller. Pieces too small to tap (a 120th
of the board) are taken by a neighbor, the splash first. The board is fine (60 by 80 by default) and drawn in
square cells (`src/lib/boards.ts`). A board is kept when it has at most 30 areas and the
fewest taps, found by search (`src/lib/solve.ts`), are at least 3. The number of shapes is not the number of taps: there
are often shortcuts.

| Tier | Taps allowed |
|---|---|
| Easy | fewest + 3 |
| Normal | fewest + 2 |
| Hard | fewest + 1 |
| Super hard | fewest |

Every tap past the fewest counts as a mistake. Check marks the last tap when the fewest is out of reach, Hint plays the
next tap of a shortest way from where the board is. As in Tower there is no clock to add to: the time tool is
"Add tap" and gives one more.

## Before it gets levels

The owner decides: the name, the sizes and colors of each chapter, a map and theme and art.
