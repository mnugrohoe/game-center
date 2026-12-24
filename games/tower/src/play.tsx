"use client";

import { EyeOff } from "lucide-react";
import { LevelMap, PlayScreen, type PlayableGame } from "@game-center/ui/game";
import { Answer, CurrentRow, Floor, PlayBoard } from "./components/PlayBoard";
import { towerLevels } from "./lib/levels";
import type { TowerLevelPuzzle } from "./lib/reason";
import { guessesOf, towerRules, type TowerBoard, type TowerMove } from "./lib/rules";
import { validateTowerGuess } from "./lib/validation";
import { art } from "./art";

/** The hidden answer above a guess, for the guide. */
const Compare = ({ answer, guess }: { answer: number[]; guess: number[] }) => (
  <div className="flex flex-col gap-3">
    <div className="flex items-center justify-center gap-6">
      <Floor row={answer} />
      <EyeOff className="mr-20 size-5 text-haze" aria-hidden />
    </div>
    <Floor row={guess} answer={answer} />
  </div>
);

export const tower: PlayableGame<TowerLevelPuzzle, TowerBoard, TowerMove> = {
  art,
  // Loose building blocks beside the path, and each level a block.
  theme: {
    plots: ["h-10 w-20 rounded-md bg-moonlight/30", "h-24 w-12 rounded-md bg-mist/20", "h-14 w-14 rounded-md bg-sunlight/30", "h-20 w-12 rounded-md bg-game-trio/30"],
    layout: "tower",
  },
  id: "tower",
  name: "Tower",
  rules: towerRules,
  levels: towerLevels,
  // From these efforts a level is normal, hard, and super hard.
  grades: [51, 61, 73],
  Board: PlayBoard,
  Answer,
  triesLeft: (puzzle, board, { attempts = 0 }) => attempts - guessesOf(puzzle, board),
  texts: {
    en: {
      chapters: ["First Floors", "Stairwell", "Mezzanine", "Clock Room", "Rooftops", "Spire"],
      goal: ({ attempts }) => `Find the hidden colors in ${attempts} guesses.`,
      answer(puzzle, { rows, current, known, answer }) {
        if (rows.some((row) => row.every((color, i) => color === current[i]))) return "This guess is on the board already.";
        const last = rows[rows.length - 1];
        if (rows.length === puzzle.given.length || current.some((color, i) => color !== known[i])) return null;
        const { exactMatches, partialMatches } = validateTowerGuess(last, answer);
        return `${exactMatches} in the right place, ${partialMatches} in the wrong place.`;
      },
      check: (n) =>
        n === 0 ? "Your guess fits every clue." : n === 1 ? "Your guess does not fit 1 clue." : `Your guess does not fit ${n} clues.`,
      lost: "The colors change with every try.",
      howTo: [
        {
          text: "Find the hidden colors. Fill the row, then tap Guess.",
          pictures: [
            {
              alt: "A row with two of four slots filled.",
              show: <CurrentRow current={[0, 3, null, null]} known={[null, null, null, null]} onClear={() => {}} />,
            },
          ],
        },
        {
          text: "A full dot: one color is in the right place.",
          pictures: [{ alt: "The first color matches the answer: one full dot.", show: <Compare answer={[0, 1, 2]} guess={[0, 3, 4]} /> }],
        },
        {
          text: "A ring: one color is right, but in the wrong place.",
          pictures: [{ alt: "The first color is the last of the answer: one ring.", show: <Compare answer={[0, 1, 2]} guess={[2, 3, 4]} /> }],
        },
        {
          text: "Dots do not say which color they mean. That is for you to find out.",
          pictures: [{ alt: "A guess with one full dot and one ring.", show: <Floor row={[4, 1, 0, 2]} answer={[4, 0, 3, 3]} /> }],
        },
        {
          text: "Stuck? A hint opens one slot, and it stays filled.",
          pictures: [
            {
              alt: "The second slot is filled and has a blue border.",
              show: <CurrentRow current={[null, 1, null, null]} known={[null, 1, null, null]} onClear={() => {}} />,
            },
          ],
        },
      ],
      reasons: {
        slot: "This color is right. It stays in your next guesses.",
        submit: "Every slot was right.",
      },
    },
  },
};

export const TowerMap = () => <LevelMap game={tower} />;
export const TowerPlay = ({ n }: { n: number }) => <PlayScreen game={tower} n={n} />;
