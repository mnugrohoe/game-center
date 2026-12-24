"use client";

import { mkRng } from "@game-center/puzzle-core";
import { findAnswers } from "../lib/generator";
import { marksFrom, type MarkKind } from "../lib/marks";
import { Grid } from "./PlayBoard";

const BOARDS: [kind: MarkKind, name: string, rule: string][] = [
  ["kropki", "Kropki", "White dot: the two differ by 1. Black dot: one is twice the other."],
  ["xv", "XV", "X: the two add up to 10. V: they add up to 5."],
  ["parity", "Odd and even", "A circle holds an odd number, a square an even one."],
  ["arrow", "Arrow", "The numbers along an arrow add up to the number in its circle."],
  ["whisper", "German whisper", "Neighbours on a green line differ by at least 5."],
  ["renban", "Renban", "A purple line holds numbers that follow each other, in any order."],
  ["palindrome", "Palindrome", "A grey line reads the same from both ends."],
  ["sandwich", "Sandwich", "A clue adds up the numbers between the 1 and the 9 of its row or column."],
  ["littleKiller", "Little killer", "A clue adds up the diagonal it points along. Numbers may repeat there."],
  ["skyscraper", "Skyscraper", "Numbers are heights: a clue counts how many are seen from its side."],
];

/** Every board of this page comes from one solved Sudoku, with some of its numbers shown. */
const ANSWER = findAnswers({ size: 9 }, Array(81).fill(0), 1)[0];
const PUZZLE = { size: 9 as const, givens: ANSWER.map((digit, i) => ((i * 7) % 5 === 0 ? digit : 0)) };
const BOARD = { digits: PUZZLE.givens, corner: Array(81).fill(0), center: Array(81).fill(0), colors: Array(81).fill(0) };

export default function SudokuBoards() {
  return (
    <main className="play-screen min-h-dvh bg-night p-4">
      <div className="mx-auto flex max-w-md flex-col gap-8">
        <header className="flex flex-col gap-2">
          <a href="/sandbox" className="play-focus text-sm text-haze underline">
            Sandbox
          </a>
          <h1 className="font-title text-2xl font-semibold">Sudoku boards</h1>
          <p className="text-sm text-haze">Drawings of variants to come. They cannot be played yet.</p>
        </header>
        {BOARDS.map(([kind, name, rule], i) => {
          const marks = marksFrom(kind, ANSWER, mkRng(i + 1));
          return (
            <section key={kind} className="flex flex-col gap-2">
              <h2 className="font-semibold">{name}</h2>
              <p className="text-sm text-haze">{rule}</p>
              {/* Room for the clues outside the board. */}
              <div className={marks.outside ? "px-6 pt-6" : undefined}>
                <Grid puzzle={PUZZLE} board={BOARD} marks={marks} />
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
