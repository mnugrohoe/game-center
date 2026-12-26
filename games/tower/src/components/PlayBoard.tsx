"use client";

import type { ReactNode } from "react";
import { Copy } from "lucide-react";
import { cn } from "@game-center/ui/cn";
import { usePatterns } from "@game-center/ui/components/ui/Motif";
import { localize, type BoardProps, beat } from "@game-center/ui/game";
import type { TowerLevelPuzzle } from "../lib/reason";
import type { TowerBoard, TowerMove } from "../lib/rules";
import { validateTowerGuess } from "../lib/validation";
import peg1 from "../art/peg-1.webp";
import peg2 from "../art/peg-2.webp";
import peg3 from "../art/peg-3.webp";
import peg4 from "../art/peg-4.webp";
import peg5 from "../art/peg-5.webp";
import plain1 from "../art/plain-1.webp";
import plain2 from "../art/plain-2.webp";
import plain3 from "../art/plain-3.webp";
import plain4 from "../art/plain-4.webp";
import plain5 from "../art/plain-5.webp";
import pinColor from "../art/pin-color.webp";
import pinPlace from "../art/pin-place.webp";
import emptySlot from "../art/slot.webp";

/** Every color has its own sign, shown when the player turns on color patterns; otherwise the pegs are plain. */
const PEGS = [
  { name: "red", art: peg1, plain: plain1 }, // plus
  { name: "yellow", art: peg2, plain: plain2 }, // star
  { name: "green", art: peg3, plain: plain3 }, // triangle
  { name: "blue", art: peg4, plain: plain4 }, // line
  { name: "purple", art: peg5, plain: plain5 }, // diamond
] as const;

const text = localize({
  en: {
    color: (color: number | null) => (color === null ? "empty" : PEGS[color].name),
    slot: (n: number) => `Slot ${n}`,
    known: "fixed by a hint",
    row: (colors: string, clue: string) => `${colors}: ${clue}`,
    clue: (place: number, color: number) => `${place} in the right place, ${color} in the wrong place`,
    copy: "Copy",
    noFit: "does not fit your guess",
    guess: "Guess",
    repeats: "Colors can repeat.",
    noRepeats: "No color repeats.",
  },
});

function Peg({ color, className }: { color: number | null; className?: string }) {
  const patterns = usePatterns();
  return (
    <span className={cn("relative block rounded-full", className)}>
      {/* The image has room for the shadow around the peg, so it is drawn larger than its box. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file */}
      <img
        src={(color === null ? emptySlot : PEGS[color][patterns ? "art" : "plain"]).src}
        alt=""
        className={cn("absolute max-w-none", color === null ? "inset-0 size-full" : "-top-1/5 -left-1/5 size-7/5")}
      />
    </span>
  );
}

/** A full pin for every color in the right place, a ring for every color in the wrong one: small, in two rows. */
function Clue({ place, color }: { place: number; color: number }) {
  return (
    <span className={cn("grid w-9 content-center justify-items-center gap-0.5", place + color > 4 ? "grid-cols-3" : "grid-cols-2")}>
      {Array.from({ length: place + color }, (_, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file
        <img key={i} src={(i < place ? pinPlace : pinColor).src} alt="" className="size-3" />
      ))}
      {place + color === 0 && <span className="col-span-full h-0.5 w-4 rounded-full bg-haze" />}
    </span>
  );
}

/** A row of pegs, with its clue when the answer is given. */
export function Floor({ row, answer, small, copy, note }: {
  row: readonly number[];
  answer?: readonly number[];
  small?: boolean;
  copy?: boolean;
  /** Stands where the clue would, for a row without one. */
  note?: ReactNode;
}) {
  const clue = answer && validateTowerGuess([...row], [...answer]);
  return (
    <span className="flex items-center justify-center gap-1">
      {/* As wide as the clue, so the pegs stand under the slots, in the middle. */}
      {(clue || note) && (
        <span className="flex w-9 justify-center">
          {/* The whole floor is the button; this says what a tap does. */}
          {copy && <Copy className="size-4 text-haze" aria-hidden />}
        </span>
      )}
      <span className="flex gap-0.5">
        {row.map((color, i) => (
          <span key={i} className="flex w-11 justify-center">
            <Peg color={color} className={small ? "size-6" : "size-7"} />
          </span>
        ))}
      </span>
      {clue ? <Clue place={clue.exactMatches} color={clue.partialMatches} /> : note && <span className="flex w-9 justify-center">{note}</span>}
    </span>
  );
}

/** The row being filled. A tap on a slot empties it. */
export function CurrentRow({ current, known, onClear }: Pick<TowerBoard, "current" | "known"> & { onClear: (slot: number) => void }) {
  return (
    <div className="flex items-center justify-center gap-0.5 rounded-2xl bg-mist/15 p-1.5">
      {current.map((color, slot) => {
        const fixed = known[slot] !== null && known[slot] === color;
        return (
          <button
            key={slot}
            type="button"
            aria-label={[text.slot(slot + 1), text.color(color), fixed && text.known].filter(Boolean).join(", ")}
            aria-disabled={color === null || fixed}
            onClick={() => color !== null && !fixed && onClear(slot)}
            className="play-focus touch-manipulation rounded-full"
          >
            <Peg
              key={color}
              color={color}
              className={cn("size-11", color !== null && "animate-pop", fixed && "ring-3 ring-moonlight ring-offset-2 ring-offset-dusk")}
            />
          </button>
        );
      })}
    </div>
  );
}

/** From here on the rows are lower, so that a tall tower still fits a phone. */
const MANY_ROWS = 5;

/** The player's board: the tower grows upwards, the row being filled is on top. */
export function PlayBoard({ puzzle, board, onMove, wrong, won }: BoardProps<TowerLevelPuzzle, TowerBoard, TowerMove>) {
  const { rows, answer, current, known } = board;
  const empty = current.indexOf(null);
  const tried = empty < 0 && rows.some((row) => row.every((color, i) => color === current[i]));
  const ready = empty < 0 && !tried;
  const small = rows.length > MANY_ROWS;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-sm text-haze">{puzzle.repeats ? text.repeats : text.noRepeats}</p>
      <div className="flex min-h-56 flex-col justify-end gap-1">
        {/* The tray is only as high as the tower, which grows upwards. */}
        <div className="flex flex-col gap-1 rounded-2xl border-2 border-dusk bg-tray p-1 shadow-press-dark">
          {!won && <CurrentRow current={current} known={known} onClear={(slot) => onMove({ slot, color: null })} />}
          <ol reversed className="flex flex-col-reverse gap-1">
            {rows.map((row, i) => {
              const { exactMatches, partialMatches } = validateTowerGuess(row, answer);
              const marked = wrong.has(`row-${i}`);
              const label = text.row(row.map(text.color).join(", "), text.clue(exactMatches, partialMatches));
              return (
                <li key={i}>
                  <button
                    type="button"
                    aria-label={[label, marked && text.noFit, text.copy].filter(Boolean).join(". ")}
                    onClick={() => onMove({ row })}
                    className={cn(
                      "play-focus flex w-full touch-manipulation items-center justify-center rounded-xl bg-dusk shadow-block transition hover:brightness-125",
                      small ? "py-0.5" : "py-1",
                      marked && "ring-2 ring-red-400",
                      // A new floor drops onto the tower.
                      i === rows.length - 1 && (won ? "animate-hop bg-tile" : "animate-drop"),
                    )}
                  >
                    <Floor row={row} answer={answer} small={small} copy={!won} />
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <div className="flex items-center justify-center gap-1.5">
        {PEGS.slice(0, puzzle.colors).map(({ name }, color) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-disabled={empty < 0}
            onClick={() => empty >= 0 && onMove({ slot: empty, color })}
            className="idle-piece play-focus max-w-11 flex-1 touch-manipulation rounded-full transition active:scale-90 aria-disabled:opacity-50"
            style={beat(color * 2)}
          >
            <Peg color={color} className="aspect-square w-full" />
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-disabled={!ready}
        onClick={() => ready && onMove({ submit: true })}
        className="play-button w-44 self-center aria-disabled:opacity-50"
      >
        {text.guess}
      </button>
    </div>
  );
}

/** The hidden answer, for a lost level. */
export const Answer = ({ board }: { board: TowerBoard }) => (
  <div role="img" aria-label={board.answer.map(text.color).join(", ")}>
    <Floor row={board.answer} />
  </div>
);
