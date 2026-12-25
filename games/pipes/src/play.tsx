"use client";

import { LevelMap, PlayScreen, type PlayableGame } from "@game-center/ui/game";
import { Piece } from "./components/HowToBoard";
import { PlayBoard } from "./components/PlayBoard";
import { pipesLevels } from "./lib/levels";
import type { PipesPuzzle } from "./lib/pipes";
import { pipesRules, type PipesBoard, type PipesMove } from "./lib/rules";
import { art } from "./art";

// Openings: 1 up, 2 right, 4 down, 8 left.
/** A finished board of 3 by 2, and the same one with a piece turned away. */
const DONE: PipesPuzzle = { width: 3, height: 2, source: 1, pieces: [6, 14, 12, 1, 1, 1] };
const OPEN: PipesPuzzle = { ...DONE, pieces: [6, 14, 12, 1, 2, 1] };

export const pipes: PlayableGame<PipesPuzzle, PipesBoard, PipesMove> = {
  art,
  // Tanks and pipe ends beside a path of straight runs and square turns.
  theme: {
    plots: ["size-14 rounded-full border-8 border-game-pipes/30", "h-8 w-20 rounded-full bg-mist/15", "h-20 w-8 rounded-md bg-moonlight/25"],
    layout: "pipes",
  },
  id: "pipes",
  name: "Connect Pipe",
  rules: pipesRules,
  levels: pipesLevels,
  // From these efforts a level is normal, hard, and super hard.
  grades: [45, 80, 130],
  Board: PlayBoard,
  texts: {
    en: {
      chapters: ["First Drops"],
      check: (marked) =>
        marked === 0 ? "No locked piece is wrong. Check looks only at locked pieces." : `${marked} wrong ${marked === 1 ? "lock" : "locks"}.`,
      howTo: [
        {
          text: "Turn the pieces until water from the square reaches every one.",
          pictures: [{ alt: "All six pieces joined to the square and full of water.", mark: "right", show: <Piece puzzle={DONE} /> }],
        },
        {
          text: "No pipe may end open.",
          pictures: [{ alt: "One piece points sideways, so two pipes end open and it stays dry.", mark: "wrong", show: <Piece puzzle={OPEN} /> }],
        },
        {
          text: "Tap to turn. Hold, or right-click, to lock a piece you are sure of.",
          pictures: [{ alt: "Two locked pieces, their pipes yellow.", show: <Piece puzzle={OPEN} locked={[0, 2]} /> }],
        },
        {
          text: "Stuck? A hint puts one piece right and locks it.",
          pictures: [{ alt: "The hinted piece is locked and ringed.", show: <Piece puzzle={DONE} locked={[4]} hinted={4} because={[1]} /> }],
        },
      ],
      reasons: {
        fix: "That lock was wrong. The piece is put right.",
        border: "No pipe can point past the border.",
        beside: "The marked pieces decide which sides it joins.",
        ends: "Two dead ends facing each other would be cut off.",
        loop: "The other ways would close a loop.",
        cut: "The other ways would shut some pieces off from the rest.",
        only: "This is how the piece lies in the answer.",
      },
    },
  },
};

export const PipesMap = () => <LevelMap game={pipes} />;
export const PipesPlay = ({ n }: { n: number }) => <PlayScreen game={pipes} n={n} />;
