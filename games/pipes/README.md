# Connect Pipe

Turn the pipes until the water from the source reaches every one. How levels are picked: [LEVELS.md](LEVELS.md). Status: chapter 1 is built; the owner still has to
play it on a phone. What all games share (score, stars, coins, tools, saving) is in [DESIGN.md](../../docs/DESIGN.md).

## In the game

| Level map | Playing | Check |
|---|---|---|
| ![Connect Pipe: level map](ss/map.webp) | ![Connect Pipe: a board with one locked piece](ss/play.webp) | ![Connect Pipe: three wrong locks marked red](ss/mistake.webp) |

| Hint | How to play | Won |
|---|---|---|
| ![Connect Pipe: a hinted piece, ringed and locked](ss/hint.webp) | ![Connect Pipe: a page of the guide](ss/guide.webp) | ![Connect Pipe: the win screen](ss/win.webp) |

## Rules

- A tap turns a piece a quarter turn. A press of 450 ms, a right click, or the L key locks or unlocks
  it; a locked piece does not turn, shakes when tapped, and its pipe is yellow with a border around the cell.
- Won: the water is in every piece and no pipe ends open. The pieces form one tree, so there is never a loop.
- Every level has one solution and needs no guess. No board has a piece with four openings.
- A mistake is a locked piece that lies wrong, counted when the player goes on to another one. Turning is never a mistake.
- Check marks the wrong locks. Hint puts a wrong lock right first, else turns and locks one more piece and says why.

## Ways of thinking

| Way | What the player sees | Effort | Time |
|---|---|---|---|
| Border | a pipe cannot point past the border | 1 | 1.5 s |
| Beside | what the pieces beside already tell: joined or not on that side | 1 | 1.5 s |
| Dead ends | two dead ends facing each other would be cut off | 3 | 3 s |
| No loops | this way would close a loop | 4 | 5 s |
| Cut off | this way would shut a group of pieces off while others are left | 6 | 8 s |

The bot (`src/lib/reason.ts`) rules out ways a piece can lie, always by the easiest way. Effort is the sum over all
steps. The estimated time is 1 s a piece plus the time of every step.

## Chapter 1: First Drops

| Levels | Board | New |
|---|---|---|
| 1–3 | 4×4 | border and beside |
| 4–6 | 5×5 | dead ends |
| 7–11 | 5×5 to 6×6 | no loops |
| 12, bonus | 5×5 | relaxed |
| 13–19 | 5×5 to 7×7 | cut off |
| 20, boss | 7×8 | time limit of 1.75 times the estimated time |

The grade limits are 45, 80, and 130.

| Level | Board | Effort | Estimated time |
|---|---|---|---|
| 1 | 4×4 | 21 | 48 s |
| 2 | 4×4 | 23 | 51 s |
| 3 | 4×4 | 26 | 55 s |
| 4 | 5×5 | 43 | 88 s |
| 5 | 5×5 | 46 | 93 s |
| 6 | 5×5 | 49 | 97 s |
| 7 | 5×5 | 47 | 95 s |
| 8 | 5×5 | 52 | 101 s |
| 9 | 5×6 | 58 | 116 s |
| 10 | 6×6 | 65 | 133 s |
| 11 | 6×6 | 71 | 140 s |
| 12 | 5×5 | 37 | 81 s |
| 13 | 5×5 | 51 | 99 s |
| 14 | 5×6 | 63 | 122 s |
| 15 | 6×6 | 72 | 143 s |
| 16 | 6×7 | 78 | 158 s |
| 17 | 6×7 | 91 | 175 s |
| 18 | 7×7 | 93 | 187 s |
| 19 | 7×7 | 101 | 196 s |
| 20 | 7×8 | 116 | 229 s, limit 410 s |

## In the sandbox only

Asked by the owner on 2026-12-25. Chapter 1 has none of these; how to pick levels with them is in [LEVELS.md](LEVELS.md).

- **Portals on the edge** (a switch): a pipe that leaves the board comes in again on the opposite side. The board has a
  dashed edge.
- **Bridges** (0 to 6): one cell with four openings that holds two separate pipes, so the water passes without mixing.
  Straight ones cross and cannot be turned. **Bent bridges** (a switch) are two bends, which turn.

The pieces still form one tree, and every board still has one solution.
