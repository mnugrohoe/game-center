"use client";

import { LevelMap, PlayScreen, type PlayableGame } from "@game-center/ui/game";
import { Row } from "./components/HowToBoard";
import { PlayBoard } from "./components/PlayBoard";
import { trioLevels } from "./lib/levels";
import { mismatchOf, type TrioPuzzle } from "./lib/reason";
import { trioRules, type TrioBoard, type TrioMove } from "./lib/rules";
import { art } from "./art";

const PLURAL = { symbol: "shapes", color: "colors", texture: "fillings", count: "numbers" } as const;

export const trios: PlayableGame<TrioPuzzle, TrioBoard, TrioMove> = {
  art,
  // Loose cards beside the path, and each level a card.
  theme: {
    plots: ["h-20 w-14 -rotate-12 rounded-lg bg-mist/30", "h-20 w-14 rotate-6 rounded-lg bg-game-trio/40", "h-20 w-14 -rotate-3 rounded-lg bg-sunlight/30", "h-20 w-14 rotate-12 rounded-lg bg-dawn/40"],
    layout: "cards",
  },
  id: "trio",
  name: "Trio",
  rules: trioRules,
  levels: trioLevels,
  // From these efforts a level is normal, hard, and super hard.
  grades: [46, 139, 211],
  Board: PlayBoard,
  texts: {
    en: {
      chapters: ["First Trios", "Full Spread", "Quick Eyes", "Deep Deck", "Wild Shuffle", "Grand Match"],
      goal: ({ target = 1 }) => (target === 1 ? "Find 1 trio." : `Find ${target} trios.`),
      answer({ cards }, { last }) {
        if (!last) return null;
        if (last.result === "found") return "That is a trio.";
        if (last.result === "again") return "You already found this trio.";
        const feature = mismatchOf(last.cards.map((place) => cards[place]));
        return feature && `Two ${PLURAL[feature]} match, one does not.`;
      },
      check: (n) =>
        n === 0 ? "Every card is in a trio you can still find." : n === 1 ? "1 card is in no trio left." : `${n} cards are in no trio left.`,
      howTo: [
        {
          text: "Tap three cards that make a trio.",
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
          text: "Two alike and one not: no trio.",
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
              alt: "One of two places is filled with a trio.",
              show: <Row cards={["1020", "1120", "1220"]} board={{ found: [[0, 1, 2]] }} target={2} />,
            },
          ],
        },
        {
          text: "Stuck? A hint picks two cards of a trio.",
          pictures: [
            { alt: "Two cards with a blue border.", show: <Row cards={["0021", "1121", "2221"]} board={{ picked: [0, 1] }} hinted /> },
          ],
        },
      ],
      reasons: {
        differ1: "Two cards of a trio that differs in one feature.",
        differ2: "Two cards of a trio that differs in two features.",
        differ3: "Two cards of a trio that differs in three features.",
        differ4: "Two cards of a trio that differs in everything.",
        third: "This was the third card.",
      },
    },
  },
};

export const TrioMap = () => <LevelMap game={trios} />;
export const TrioPlay = ({ n }: { n: number }) => <PlayScreen game={trios} n={n} />;
