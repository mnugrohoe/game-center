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
        "Tap a cell to place a sun, again for a moon, and once more to clear it.",
        "Every row and column has as many suns as moons.",
        "Never three of the same next to each other, across or down.",
        "Cells joined by = are the same. Cells joined by × are different.",
      ],
      reasons: {
        fix: "This entry did not fit, so it was changed.",
        neighbours: "The cells or the link next to it leave only one choice.",
        count: "This line already has all its suns or all its moons.",
        line: "Every way to complete this line has the same symbol here.",
        whatIf: "The other symbol leads to a dead end a few steps later.",
      },
    },
  },
};

export const MamboMap = () => <LevelMap game={mambo} />;
export const MamboPlay = ({ n }: { n: number }) => <PlayScreen game={mambo} n={n} />;
