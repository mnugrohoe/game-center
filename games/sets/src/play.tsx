"use client";

import { LevelMap, PlayScreen, type PlayableGame } from "@game-center/ui/game";
import { Row } from "./components/HowToBoard";
import { PlayBoard } from "./components/PlayBoard";
import { setsLevels } from "./lib/levels";
import { mismatchOf, type SetsPuzzle } from "./lib/reason";
import { setsRules, type SetsBoard, type SetsMove } from "./lib/rules";

const PLURAL = { symbol: "shapes", color: "colors", texture: "fillings", count: "numbers" } as const;

const sets: PlayableGame<SetsPuzzle, SetsBoard, SetsMove> = {
  id: "sets",
  name: "Sets",
  rules: setsRules,
  levels: setsLevels,
  Board: PlayBoard,
  texts: {
    en: {
      chapters: ["First Sets"],
      goal: ({ target = 1 }) => (target === 1 ? "Find 1 Set." : `Find ${target} Sets.`),
      answer({ cards }, { last }) {
        if (!last) return null;
        if (last.result === "found") return "That is a Set.";
        if (last.result === "again") return "You already found this Set.";
        const feature = mismatchOf(last.cards.map((place) => cards[place]));
        return feature && `Two ${PLURAL[feature]} match, one does not.`;
      },
      check: (n) =>
        n === 0 ? "Every card is in a Set you can still find." : n === 1 ? "1 card is in no Set left." : `${n} cards are in no Set left.`,
      howTo: [
        {
          text: "Tap three cards that make a Set.",
          pictures: [
            { alt: "Two of three cards are picked.", show: <Row cards={["0020", "0021", "0022"]} board={{ picked: [0, 1] }} /> },
          ],
        },
        {
          text: "Shape, color, filling, number: each is all the same or all different.",
          pictures: [
            { alt: "same shape, color, and filling; different numbers", mark: "right", show: <Row cards={["2110", "2111", "2112"]} /> },
            { alt: "everything is different", mark: "right", show: <Row cards={["0020", "1101", "2212"]} /> },
          ],
        },
        {
          text: "Two alike and one not: no Set.",
          pictures: [
            { alt: "three hearts in three colors", mark: "right", show: <Row cards={["2020", "2120", "2220"]} /> },
            {
              alt: "two orange hearts and a green one",
              mark: "wrong",
              show: <Row cards={["2020", "2021", "2122"]} board={{ last: { cards: [0, 1, 2], result: "wrong" } }} />,
            },
          ],
        },
        {
          text: "Fill every place above the cards. A card can be used again.",
          pictures: [
            {
              alt: "One of two places is filled with a Set.",
              show: <Row cards={["1020", "1120", "1220"]} board={{ found: [[0, 1, 2]] }} target={2} />,
            },
          ],
        },
        {
          text: "Stuck? A hint picks two cards of a Set.",
          pictures: [
            { alt: "Two cards with a blue border.", show: <Row cards={["0021", "1121", "2221"]} board={{ picked: [0, 1] }} hinted /> },
          ],
        },
      ],
      reasons: {
        differ1: "Two cards of a Set that differs in one feature.",
        differ2: "Two cards of a Set that differs in two features.",
        differ3: "Two cards of a Set that differs in three features.",
        differ4: "Two cards of a Set that differs in everything.",
        third: "This was the third card.",
      },
    },
  },
};

export const SetsMap = () => <LevelMap game={sets} />;
export const SetsPlay = ({ n }: { n: number }) => <PlayScreen game={sets} n={n} />;
