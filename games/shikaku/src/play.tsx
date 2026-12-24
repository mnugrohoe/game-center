"use client";

import { LevelMap, PlayScreen, type PlayableGame } from "@game-center/ui/game";
import { Piece } from "./components/HowToBoard";
import { PlayBoard } from "./components/PlayBoard";
import { shikakuLevels } from "./lib/levels";
import type { Box, ShikakuLevelPuzzle } from "./lib/reason";
import { faultOf, shikakuRules, type Fault, type ShikakuMove } from "./lib/rules";
import { art } from "./art";

const FAULTS: Record<Fault, string> = {
  none: "This rectangle has no number.",
  many: "This rectangle has more than one number.",
  size: "The number and the size of this rectangle differ.",
};

/** The guide's example: two threes, one for each row. */
const PAIR: [number, number, number][] = [[0, 0, 3], [2, 1, 3]];
const TOP = { x: 0, y: 0, w: 3, h: 1 };
const BOTTOM = { x: 0, y: 1, w: 3, h: 1 };

export const shikaku: PlayableGame<ShikakuLevelPuzzle, Box[], ShikakuMove> = {
  art,
  theme: { plots: ["bg-game-shikaku/40", "bg-sunlight/40", "bg-moonlight/40", "bg-dawn/40"], layout: "rows" },
  id: "shikaku",
  name: "Shikaku",
  rules: shikakuRules,
  levels: shikakuLevels,
  // From these efforts a level is normal, hard, and super hard.
  grades: [46, 103, 155],
  Board: PlayBoard,
  texts: {
    en: {
      chapters: ["First Plots", "Orchard", "River Fields", "Terraces", "Old Town", "Harvest"],
      answer(puzzle, board) {
        const fault = board.map((box) => faultOf(puzzle, box)).findLast((one) => one !== null);
        return fault && FAULTS[fault];
      },
      check: (n) =>
        n === 0 ? "Every rectangle can stay." : n === 1 ? "1 rectangle cannot stay." : `${n} rectangles cannot stay.`,
      howTo: [
        {
          text: "Drag to draw a rectangle. Tap it to remove it.",
          pictures: [{ alt: "A rectangle of three cells in the top row.", show: <Piece clues={PAIR} boxes={[TOP]} /> }],
        },
        {
          text: "Every rectangle holds one number.",
          pictures: [
            {
              alt: "A rectangle that holds two numbers is red.",
              mark: "wrong",
              show: <Piece clues={PAIR} boxes={[{ x: 0, y: 0, w: 3, h: 2 }]} />,
            },
          ],
        },
        {
          text: "The number is how many cells its rectangle has.",
          pictures: [
            {
              alt: "A rectangle of two cells that holds a three is red.",
              mark: "wrong",
              show: <Piece clues={PAIR} boxes={[{ x: 0, y: 0, w: 2, h: 1 }]} />,
            },
          ],
        },
        {
          text: "The rectangles fill the whole board.",
          pictures: [
            { alt: "Two rectangles of three cells fill the board.", mark: "right", show: <Piece clues={PAIR} boxes={[TOP, BOTTOM]} /> },
          ],
        },
        {
          text: "Stuck? A hint draws a rectangle and shows why.",
          pictures: [
            {
              alt: "A three fits in one rectangle only, along the top row.",
              show: <Piece clues={PAIR} boxes={[TOP]} hint={{ box: TOP }} because={[[0, 0]]} />,
            },
          ],
        },
      ],
      reasons: {
        fix: "This rectangle could not stay. It is gone now.",
        single: "The marked number fits in one rectangle only.",
        reach: "Only one number can reach the marked cell.",
        shared: "Every rectangle of the marked number covers the same cells.",
        noRoom: "Another choice for the marked number would leave no room.",
        whatIf: "Another choice for the marked number leads to a dead end.",
        free: "More than one way works here. This is one of them.",
      },
    },
  },
};

export const ShikakuMap = () => <LevelMap game={shikaku} />;
export const ShikakuPlay = ({ n }: { n: number }) => <PlayScreen game={shikaku} n={n} />;
