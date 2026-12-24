"use client";

import { Diamond, Minus, Plus, Star, Triangle, type LucideIcon } from "lucide-react";
import { cn } from "@game-center/ui/cn";
import { localize, type BoardProps, beat } from "@game-center/ui/game";
import type { TowerLevelPuzzle } from "../lib/reason";
import type { TowerBoard, TowerMove } from "../lib/rules";
import { validateTowerGuess } from "../lib/validation";

/** Every color has its own sign, so the game does not depend on seeing color. */
const PEGS: { name: string; color: string; Sign: LucideIcon; filled?: boolean }[] = [
  { name: "red", color: "#f0616d", Sign: Plus },
  { name: "yellow", color: "#ffc54a", Sign: Star, filled: true },
  { name: "green", color: "#8fe0c2", Sign: Triangle, filled: true },
  { name: "blue", color: "#9ccbff", Sign: Minus },
  { name: "purple", color: "#c9a7ff", Sign: Diamond, filled: true },
];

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
  if (color === null) return <span className={cn("block rounded-full border-2 border-dashed border-haze/60", className)} />;
  const { color: background, Sign, filled } = PEGS[color];
  return (
    <span className={cn("flex items-center justify-center rounded-full text-night", className)} style={{ background }}>
      <Sign className={cn("size-3/5 overflow-visible", filled && "fill-current")} strokeWidth={3.5} aria-hidden />
    </span>
  );
}

/** A full dot for every color in the right place, a ring for every color in the wrong one. */
function Clue({ place, color }: { place: number; color: number }) {
  return (
    <span className="flex w-20 items-center gap-1.5">
      {Array.from({ length: place + color }, (_, i) => (
        <span key={i} className={cn("size-3.5 rounded-full", i < place ? "bg-sunlight" : "border-3 border-mist")} />
      ))}
      {place + color === 0 && <span className="h-0.5 w-4 rounded-full bg-haze" />}
    </span>
  );
}

/** A row of pegs, with its clue when the answer is given. */
export function Floor({ row, answer, small }: { row: readonly number[]; answer?: readonly number[]; small?: boolean }) {
  const clue = answer && validateTowerGuess([...row], [...answer]);
  return (
    <span className="flex items-center justify-center gap-6">
      <span className="flex gap-2">
        {row.map((color, i) => (
          <Peg key={i} color={color} className={small ? "size-6" : "size-7"} />
        ))}
      </span>
      {clue && <Clue place={clue.exactMatches} color={clue.partialMatches} />}
    </span>
  );
}

/** The row being filled. A tap on a slot empties it. */
export function CurrentRow({ current, known, onClear }: Pick<TowerBoard, "current" | "known"> & { onClear: (slot: number) => void }) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-2xl bg-mist/15 p-1.5">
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
                    "play-focus flex w-full touch-manipulation items-center justify-center rounded-xl border-2 border-transparent bg-night/60 transition hover:bg-night",
                    !small && "py-0.5",
                    marked && "border-red-400",
                    won && i === rows.length - 1 && "animate-hop bg-mist/15",
                  )}
                >
                  <Floor row={row} answer={answer} small={small} />
                </button>
              </li>
            );
          })}
        </ol>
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
        <button
          type="button"
          aria-disabled={!ready}
          onClick={() => ready && onMove({ submit: true })}
          className="play-button ml-1.5 px-3 aria-disabled:opacity-50"
        >
          {text.guess}
        </button>
      </div>
    </div>
  );
}

/** The hidden answer, for a lost level. */
export const Answer = ({ board }: { board: TowerBoard }) => (
  <div role="img" aria-label={board.answer.map(text.color).join(", ")}>
    <Floor row={board.answer} />
  </div>
);
