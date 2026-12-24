"use client";

import { LevelMap, PlayScreen, type PlayableGame } from "@game-center/ui/game";
import { Row, TapCycle } from "./components/HowToBoard";
import { PlayBoard } from "./components/PlayBoard";
import { orbitLevels } from "./lib/levels";
import type { Grid, OrbitLevelPuzzle } from "./lib/reason";
import { orbitRules, type OrbitMove } from "./lib/rules";
import { art } from "./art";

export const orbit: PlayableGame<OrbitLevelPuzzle, Grid, OrbitMove> = {
  art,
  // Planets beside the path, and each level won a small moon.
  theme: {
    plots: ["size-16 rounded-full bg-sunlight/40", "size-20 rounded-full bg-moonlight/30", "size-12 rounded-full bg-dawn/50", "size-14 rounded-full border-4 border-mist/30 bg-tile"],
    layout: "arcs",
  },
  id: "orbit",
  name: "Orbit",
  rules: orbitRules,
  levels: orbitLevels,
  // From these efforts a level is normal, hard, and super hard.
  grades: [52, 72, 91],
  Board: PlayBoard,
  texts: {
    en: {
      chapters: ["First Light", "Twin Moons", "Long Night", "Solstice", "Eclipse", "Aurora"],
      howTo: [
        {
          text: "Tap a cell to change it.",
          pictures: [{ alt: "An empty cell becomes a sun, then a moon.", show: <TapCycle /> }],
        },
        {
          text: "Never three of the same in a row.",
          pictures: [
            { alt: "sun, sun, moon", mark: "right", show: <Row cells={[1, 1, 2, 0]} /> },
            { alt: "sun, sun, sun", mark: "wrong", show: <Row cells={[1, 1, 1, 0]} /> },
          ],
        },
        {
          text: "Every row and column has as many suns as moons.",
          pictures: [
            { alt: "two suns and two moons", mark: "right", show: <Row cells={[1, 2, 2, 1]} /> },
            { alt: "three suns and one moon", mark: "wrong", show: <Row cells={[1, 2, 1, 1]} /> },
          ],
        },
        {
          text: "= means the same, × means different.",
          pictures: [
            { alt: "two moons joined by =", mark: "right", show: <Row cells={[0, 2, 2, 0]} link="=" /> },
            { alt: "a sun and a moon joined by ×", mark: "right", show: <Row cells={[0, 1, 2, 0]} link="x" /> },
          ],
        },
        {
          text: "Stuck? A hint fills one cell and shows why.",
          pictures: [
            {
              alt: "Two suns with a dashed border explain the new moon next to them.",
              show: <Row cells={[1, 1, 2, 0]} hinted={2} because={[0, 1]} />,
            },
          ],
        },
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

export const OrbitMap = () => <LevelMap game={orbit} />;
export const OrbitPlay = ({ n }: { n: number }) => <PlayScreen game={orbit} n={n} />;
