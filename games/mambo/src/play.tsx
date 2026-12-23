"use client";

import { LevelMap, PlayScreen, type PlayableGame } from "@game-center/ui/game";
import { PlayBoard } from "./components/PlayBoard";
import { mamboLevels } from "./lib/levels";
import type { Grid, MamboLevelPuzzle } from "./lib/reason";
import { mamboRules, type MamboMove } from "./lib/rules";

const mambo: PlayableGame<MamboLevelPuzzle, Grid, MamboMove> = {
  id: "mambo",
  name: "Mambo",
  rules: mamboRules,
  levels: mamboLevels,
  Board: PlayBoard,
  texts: {
    en: {
      chapters: ["First Light"],
      howTo: [
        "Tap a cell: sun, moon, empty.",
        "Every row and column needs as many suns as moons.",
        "Never three of the same in a row.",
        "= joins equal cells, × joins different ones.",
      ],
      reasons: {
        fix: "This entry was wrong. It is fixed now.",
        neighbours: "The cells next to it leave one choice.",
        count: "One symbol is used up in this line.",
        line: "This line allows only one symbol here.",
        whatIf: "The other symbol leads to a dead end.",
        free: "More than one way works here. This is one of them.",
      },
    },
  },
};

export const MamboMap = () => <LevelMap game={mambo} />;
export const MamboPlay = ({ n }: { n: number }) => <PlayScreen game={mambo} n={n} />;
