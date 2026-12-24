"use client";

import { LevelMap, PlayScreen, type PlayableGame } from "@game-center/ui/game";
import { Piece, TapCycle } from "./components/HowToBoard";
import { PlayBoard } from "./components/PlayBoard";
import { kingsLevels } from "./lib/levels";
import type { KingsLevelPuzzle, Marks } from "./lib/reason";
import { conflictsOf, kingsRules, type Conflict, type KingsMove } from "./lib/rules";
import { art } from "./art";

const REGIONS = ["0001", "2011", "2231", "2333"];

const CONFLICTS: Record<Conflict, string> = {
  row: "Two kings in one row.",
  column: "Two kings in one column.",
  region: "Two kings in one region.",
  touch: "These kings touch.",
};

export const kings: PlayableGame<KingsLevelPuzzle, Marks, KingsMove> = {
  art,
  // Castle towers beside the path, and each level a shield.
  theme: {
    plots: ["h-20 w-14 rounded-t-4xl rounded-b-md bg-game-kings/30", "h-20 w-12 rounded-t-4xl rounded-b-md bg-mist/20", "h-16 w-14 rounded-t-4xl rounded-b-md bg-sunlight/30", "h-20 w-12 rounded-t-4xl rounded-b-md bg-game-trio/30"],
    layout: "stairs",
  },
  id: "kings",
  name: "Kings",
  rules: kingsRules,
  levels: kingsLevels,
  // From these efforts a level is normal, hard, and super hard.
  grades: [42, 67, 92],
  Board: PlayBoard,
  texts: {
    en: {
      chapters: ["First Court", "Rose Garden", "Great Hall", "Winter Keep", "War Room", "Coronation"],
      answer(puzzle, board) {
        const { kind } = conflictsOf(puzzle, board);
        return kind && CONFLICTS[kind];
      },
      howTo: [
        {
          text: "Tap for a cross, tap again for a king. Swipe to cross out more.",
          pictures: [{ alt: "An empty cell gets a cross, then a king.", show: <TapCycle /> }],
        },
        {
          text: "One king in every row, column, and region.",
          pictures: [
            {
              alt: "Four kings on a board of four rows, four columns, and four regions.",
              show: <Piece regions={REGIONS} marks={["0200", "0002", "2000", "0020"]} />,
            },
          ],
        },
        {
          text: "Kings never touch, not even at a corner.",
          pictures: [
            {
              alt: "Two kings that touch at a corner are red.",
              mark: "wrong",
              show: <Piece regions={["0001", "0011", "2233"]} marks={["0200", "0020", "0000"]} />,
            },
          ],
        },
        {
          text: "Dots show where no king can stand any more.",
          pictures: [
            {
              alt: "One king, with dots in its row, column, region, and all cells around it.",
              show: <Piece regions={REGIONS} marks={["0200", "0000", "0000", "0000"]} />,
            },
          ],
        },
        {
          text: "Stuck? A hint shows the next step and why.",
          pictures: [
            {
              alt: "A region lies in one row. The other cells of that row are crossed out.",
              show: (
                <Piece
                  regions={["1002", "1122", "1332"]}
                  marks={["1001", "0000", "0000"]}
                  hinted={[[0, 0], [0, 3]]}
                  because={[[0, 1], [0, 2]]}
                />
              ),
            },
          ],
        },
      ],
      reasons: {
        fixKing: "This king was wrong. It is crossed out now.",
        fixCross: "This cross was wrong. A king belongs here.",
        single: "The marked cells have no other place for a king.",
        line: "The marked cells need this line for their king.",
        noRoom: "A king here would block all marked cells, and one of them needs a king.",
        lines: "The marked cells need two kings, so none is left for these cells.",
        whatIf: "A king here leads to a dead end.",
        free: "More than one way works here. This is one of them.",
      },
    },
  },
};

export const KingsMap = () => <LevelMap game={kings} />;
export const KingsPlay = ({ n }: { n: number }) => <PlayScreen game={kings} n={n} />;
