"use client";

import { LevelMap, PlayScreen, type PlayableGame } from "@game-center/ui/game";
import { Draw, Piece } from "./components/HowToBoard";
import { PlayBoard } from "./components/PlayBoard";
import { trailLevels } from "./lib/levels";
import type { TrailLevelPuzzle } from "./lib/reason";
import { brokenOf, trailRules, type Broken, type TrailBoard, type TrailMove } from "./lib/rules";
import { art } from "./art";

const SMALL: TrailLevelPuzzle = { width: 3, height: 3, numbers: [0, 2, 8], walls: [] };
const ROW: TrailLevelPuzzle = { width: 3, height: 1, numbers: [0, 2], walls: [] };

const BROKEN: Record<Broken, string> = {
  loop: "This line closes a loop.",
  order: "These numbers are out of order.",
  early: "The last number is reached too early.",
};

export const trail: PlayableGame<TrailLevelPuzzle, TrailBoard, TrailMove> = {
  art,
  // Hills and stepping stones beside the path, and each level a marker on the way.
  theme: {
    plots: ["h-14 w-20 rounded-t-4xl rounded-b-md bg-game-trail/30", "h-8 w-16 rounded-full bg-mist/20", "h-12 w-16 rounded-t-4xl rounded-b-md bg-sunlight/30", "h-6 w-12 rounded-full bg-game-shikaku/30"],
    layout: "winding",
  },
  id: "trail",
  name: "Trail",
  rules: trailRules,
  levels: trailLevels,
  // From these efforts a level is normal, hard, and super hard.
  grades: [50, 79, 113],
  Board: PlayBoard,
  texts: {
    en: {
      chapters: ["First Trail", "Winding Way", "Hill Path", "Deep Woods", "High Pass", "Summit"],
      answer(puzzle, board) {
        const { kind } = brokenOf(puzzle, board);
        return kind && BROKEN[kind];
      },
      check: (marked) => `${marked} wrong ${marked === 1 ? "line" : "lines"}.`,
      howTo: [
        {
          text: "Draw one line through every cell, from 1 to the last number.",
          pictures: [
            {
              alt: "A finished line through all nine cells, passing 1, 2, and 3.",
              show: <Piece puzzle={SMALL} line={[[0, 1, 2, 5, 4, 3, 6, 7, 8]]} />,
            },
          ],
        },
        {
          text: "Pass the numbers in order.",
          pictures: [
            {
              alt: "A line from 1 to 3 that leaves 2 out is red.",
              mark: "wrong",
              show: <Piece puzzle={SMALL} line={[[0, 3, 4, 7, 8]]} />,
            },
          ],
        },
        {
          text: "The line cannot cross a wall.",
          pictures: [
            {
              alt: "A finished line that goes around two walls.",
              show: <Piece puzzle={{ ...SMALL, walls: [[0, 3], [1, 4]] }} line={[[0, 1, 2, 5, 4, 3, 6, 7, 8]]} />,
            },
          ],
        },
        {
          text: "Drag from 1 to draw, go back to rub out. You can also tap the next cell.",
          pictures: [{ alt: "A line over three cells, then one cell shorter.", show: <Draw puzzle={ROW} /> }],
        },
        {
          text: "Stuck? A hint draws the next step of your line and shows why.",
          pictures: [
            {
              alt: "The line ends in a corner with one side open, and a hint draws it.",
              show: <Piece puzzle={SMALL} line={[[0, 3, 6, 7]]} hinted={[6, 7]} because={6} />,
            },
          ],
        },
      ],
      reasons: {
        fixLink: "The line left the answer between the marked cells. It is rubbed out from there.",
        two: "The marked cell has no other way to go.",
        loop: "The other way from the marked cell would close a loop.",
        order: "The other way from the marked cell would break the order, or reach the last number too early.",
        free: "This line is part of the answer.",
      },
    },
  },
};

export const TrailMap = () => <LevelMap game={trail} />;
export const TrailPlay = ({ n }: { n: number }) => <PlayScreen game={trail} n={n} />;
