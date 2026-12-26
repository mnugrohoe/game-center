"use client";

import type { PlayableGame } from "@game-center/ui/game";
import { Canvas, PlayBoard } from "./components/PlayBoard";
import { splashRules, type SplashBoard, type SplashMove } from "./lib/rules";
import type { SplashPuzzle } from "./lib/splash";

/** Small boards for the guide, drawn three times finer so that their edges curve like the real ones. */
const fine = (cells: number[], width: number) =>
  Array.from({ length: cells.length * 9 }, (_, i) => cells[Math.floor(i / (width * 9)) * width + Math.floor((i % (width * 3)) / 3)]);

const Picture = ({ cells, width = 4 }: { cells: number[]; width?: number }) => (
  <div className="w-20">
    <Canvas puzzle={{ width: width * 3, height: (cells.length / width) * 3, colors: 3, cells: [], shortest: 0 }} cells={fine(cells, width)} />
  </div>
);

// 0 yellow, 1 blue, 2 pink: a yellow patch inside pink, on blue
const NESTED = [1, 1, 1, 1, 2, 0, 2, 1, 2, 2, 2, 1];
const JOINED = [1, 1, 1, 1, 2, 2, 2, 1, 2, 2, 2, 1];
// blue above and below a pink band
const APART = [1, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 1];
const TOP = [2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1];

/** A draft: it has no levels yet, only its sandbox. */
export const splash: PlayableGame<SplashPuzzle, SplashBoard, SplashMove> = {
  id: "splash",
  name: "Splash",
  rules: splashRules,
  levels: [],
  // From these efforts a board is normal, hard, and super hard: 2, 1, and no taps to spare.
  grades: [100, 200, 300],
  Board: PlayBoard,
  ownPad: true,
  tryWord: "tap",
  triesLeft: (_, { taps }, { attempts = 0 }) => Math.max(0, attempts - taps),
  texts: {
    en: {
      chapters: [],
      goal: ({ attempts }) => `Make the board one color in ${attempts} taps.`,
      check: (marked) => (marked === 0 ? "The fewest taps are still within reach." : "The last tap left the shortest way. Undo it."),
      howTo: [
        {
          text: "Pick a color, then tap an area. Here pink goes into the yellow patch.",
          pictures: [
            { alt: "A yellow patch inside a pink area.", show: <Picture cells={NESTED} /> },
            { alt: "The patch is pink and part of the area around it.", show: <Picture cells={JOINED} /> },
          ],
        },
        {
          text: "Only the area you tap changes. It joins neighbors of its new color.",
          pictures: [
            { alt: "Blue above and below a pink band.", show: <Picture cells={APART} /> },
            { alt: "Pink was poured into the top blue only. The bottom blue stays.", show: <Picture cells={TOP} /> },
          ],
        },
        {
          text: "Make the whole board one color before the taps run out.",
          pictures: [{ alt: "The whole board is blue.", mark: "right", show: <Picture cells={JOINED.map(() => 1)} /> }],
        },
      ],
      reasons: {
        step: "This tap is on a shortest way.",
        late: "You are past the shortest way. This is the best tap from here; undo to get back.",
      },
    },
  },
};
