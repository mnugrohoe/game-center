"use client";

import { LevelMap, PlayScreen, type PlayableGame } from "@game-center/ui/game";
import { Piece } from "./components/HowToBoard";
import { PlayBoard } from "./components/PlayBoard";
import { sudokuLevels } from "./lib/levels";
import { GRADE_CUTS } from "./lib/recipes";
import type { SudokuLevelPuzzle } from "./lib/reason";
import { conflictsOf, seenBy, sudokuRules, type SudokuBoard, type SudokuMove } from "./lib/rules";
import { art } from "./art";

/** The guide explains a variant only once a level has its rule. */
const uses = (rule: "regions" | "diagonal" | "thermos" | "cages") => sudokuLevels.some((level) => level.puzzle[rule]);

/** Why the hint's digit is right, by the heaviest technique on the way to it. */
const REASONS: Record<string, string> = {
  fixWrong: "This number was wrong. It is erased now.",
  free: "This number belongs here.",
  fullHouse: "Only one cell was left in its row, column, or box.",
  hiddenSingle: "In the marked row, column, or box, this number fits nowhere else.",
  nakedSingle: "Every other number is already in sight of this cell.",
  pointing: "A number is locked in one line of a box, so it leaves the rest of that line.",
  claiming: "A line keeps a number inside one box, so it leaves the rest of that box.",
  nakedPair: "Two cells share two numbers, so no other cell there can take them.",
  hiddenPair: "Two numbers fit only in two cells, so those cells hold nothing else.",
  nakedTriple: "Three cells share three numbers, so no other cell there can take them.",
  hiddenTriple: "Three numbers fit only in three cells, so those cells hold nothing else.",
  nakedQuad: "Four cells share four numbers, so no other cell there can take them.",
  hiddenQuad: "Four numbers fit only in four cells, so those cells hold nothing else.",
  xWing: "X-Wing: in two lines a number fits only in the same two places across.",
  skyscraper: "Skyscraper: one of the two far ends must hold the number.",
  twoStringKite: "2-String Kite: a row and a column joined in one box decide a cell.",
  emptyRectangle: "Empty rectangle: a box and a pair together rule out a cell.",
  swordfish: "Swordfish: three lines keep a number in three places across.",
  uniqueRectangle: "Unique rectangle: otherwise the puzzle would have two answers.",
  bugPlusOne: "BUG+1: otherwise the puzzle would have two answers.",
  xyWing: "XY-Wing: whatever the middle cell is, one of its two wings takes the number.",
  xyzWing: "XYZ-Wing: one of three joined cells must take the number.",
  wWing: "W-Wing: two equal pairs, joined by one number, settle the other.",
  simpleColoring: "Coloring: following one number through its pairs shows where it cannot be.",
  finnedXWing: "Finned X-Wing: an X-Wing with one spare place still rules out cells near it.",
  jellyfish: "Jellyfish: four lines keep a number in four places across.",
  finnedSwordfish: "Finned Swordfish: a Swordfish with a spare place still rules out cells near it.",
  finnedJellyfish: "Finned Jellyfish: a Jellyfish with a spare place still rules out cells near it.",
  xyChain: "XY-Chain: a chain of two-number cells puts a number at one of its ends.",
  alternatingChain: "Chain: following what each choice forces shows that one end is true.",
  alsXz: "ALS-XZ: two groups with one number to spare settle another number.",
  cageSingle: "The other numbers of this cage leave one number for the last cell.",
  thermoOrder: "Numbers rise from the bulb, so some are too low or too high here.",
  cageSums: "Only some sets of numbers reach the sum of this cage.",
  parity: "A grey circle takes odd numbers only, a grey square even ones.",
  dot: "The dot leaves only some numbers for these two cells.",
  sign: "The sign leaves only some pairs for these two cells.",
  whisper: "Neighbours on this line must be far apart.",
  renban: "This line holds numbers that follow each other.",
  palindrome: "This line reads the same from both ends.",
  arrow: "The arrow must add up to the number in its circle.",
  nonConsecutive: "Cells side by side never hold numbers that follow each other.",
  compare: "The sign says which of the two cells is smaller.",
  clone: "Shapes of one color hold the same numbers in the same places.",
  between: "Numbers on the line lie between the numbers in its two circles.",
  zipper: "Cells equally far from the middle add up to the middle.",
  regionSum: "Each box cuts this line into pieces of the same sum.",
  entropic: "Every three in a row on this line take one low, one middle, and one high number.",
  modular: "Every three in a row on this line leave three different rests after dividing by 3.",
  sandwich: "Only some places of 1 and the highest number give this sum.",
  skyscraperClue: "Only some orders show this many from the side.",
  littleKiller: "Only some numbers let this diagonal reach its sum.",
  fortyFive: "A row, column, or box always adds up to the same total, so its cages settle the last cell.",
};

export const sudoku: PlayableGame<SudokuLevelPuzzle, SudokuBoard, SudokuMove> = {
  art,
  // Number tiles beside the path, and the levels in blocks of nine.
  theme: {
    plots: ["size-14 rounded-lg bg-game-sudoku/25", "size-12 rounded-lg bg-mist/15", "size-16 rounded-lg bg-moonlight/20", "size-12 rounded-lg bg-sunlight/25"],
    layout: "blocks",
  },
  id: "sudoku",
  name: "Sudoku",
  rules: sudokuRules,
  levels: sudokuLevels,
  grades: GRADE_CUTS,
  Board: PlayBoard,
  ownPad: true,
  texts: {
    en: {
      chapters: ["First Grid"],
      answer: (puzzle, board) => {
        const { repeat, sum, order, clue } = conflictsOf(seenBy(puzzle, board.digits), board.digits);
        return repeat ? "The same number twice." : sum ? "A cage does not add up." : order ? "A thermometer does not rise." : clue ? "A clue is broken." : null;
      },
      howTo: [
        {
          text: "Pick a cell, then a number.",
          pictures: [{ alt: "A board of four rows with some numbers given.", show: <Piece rows={["1030", "0401", "2040", "0302"]} /> }],
        },
        {
          text: "Every row, column, and box holds each number once.",
          pictures: [{ alt: "A full board: no number repeats in a row, column, or box.", mark: "right", show: <Piece rows={["1234", "3412", "2143", "4321"]} /> }],
        },
        {
          text: "The same number twice is red.",
          pictures: [{ alt: "Two ones in one row are red.", mark: "wrong", show: <Piece rows={["1001", "0000", "0000", "0000"]} givens={["1000", "0000", "0000", "0000"]} /> }],
        },
        {
          text: "Switch to corner or center marks to note numbers you still think about.",
          pictures: [{ alt: "A cell with the small notes two and four.", show: <Piece rows={["1030", "0000", "0000", "0000"]} notes={{ 1: [2, 4] }} /> }],
        },
        ...(uses("regions")
          ? [
            {
              text: "Jigsaw: odd shapes take the place of the boxes.",
              pictures: [{ alt: "A board of four rows cut into four odd shapes.", show: <Piece rows={["1000", "0000", "0000", "0000"]} spec={{ regions: [0, 0, 0, 1, 0, 2, 1, 1, 2, 2, 3, 1, 2, 3, 3, 3] }} /> }],
            },
            ]
          : []),
        ...(uses("diagonal")
          ? [
            {
              text: "Diagonal: both long diagonals hold each number once too.",
              pictures: [{ alt: "Numbers one to four stand along a marked diagonal.", show: <Piece rows={["1000", "0200", "0030", "0004"]} spec={{ diagonal: true }} /> }],
            },
            ]
          : []),
        ...(uses("thermos")
          ? [
            {
              text: "Thermo: numbers rise from the round bulb to the tip.",
              pictures: [{ alt: "A thermometer holds one, two, and four from its bulb.", show: <Piece rows={["1240", "0000", "0000", "0000"]} spec={{ thermos: [[0, 1, 2]] }} /> }],
            },
            ]
          : []),
        ...(uses("cages")
          ? [
            {
              text: "Killer: a cage adds up to its small number, and never repeats a number.",
              pictures: [{ alt: "A cage of two cells adds up to seven with three and four.", show: <Piece rows={["3400", "0000", "0000", "0000"]} spec={{ cages: [{ sum: 7, cells: [0, 1] }] }} /> }],
            },
            ]
          : []),
        {
          text: "Stuck? A hint shows the next number and the way of thinking behind it.",
          pictures: [{ alt: "Three numbers of a row are marked, so the fourth is known.", show: <Piece rows={["1230", "0000", "0000", "0000"]} because={[0, 1, 2]} /> }],
        },
      ],
      reasons: REASONS,
    },
  },
};

export const SudokuMap = () => <LevelMap game={sudoku} />;
export const SudokuPlay = ({ n }: { n: number }) => <PlayScreen game={sudoku} n={n} />;
