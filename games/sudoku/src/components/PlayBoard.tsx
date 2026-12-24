"use client";

import { useState, type KeyboardEvent } from "react";
import { Eraser, Pencil } from "lucide-react";
import { cn } from "@game-center/ui/cn";
import { beat, localize, type BoardProps } from "@game-center/ui/game";
import { bit, digitsOf, shapeOf } from "../lib/grid";
import type { SudokuLevelPuzzle } from "../lib/reason";
import { conflictsOf, placeKey, type SudokuBoard, type SudokuMove } from "../lib/rules";

const text = localize({
  en: {
    cell: (row: number, column: number) => `Row ${row}, column ${column}`,
    empty: "empty",
    given: "given",
    notes: (digits: string) => `notes ${digits}`,
    wrong: "wrong",
    hinted: "hint",
    because: "reason for the hint",
    pad: "Digits",
    note: "Notes",
    erase: "Erase",
  },
});

interface GridProps {
  puzzle: SudokuLevelPuzzle;
  board: SudokuBoard;
  selected?: number | null;
  onSelect?: (cell: number) => void;
  onKey?: (event: KeyboardEvent, cell: number) => void;
  wrong?: ReadonlySet<string>;
  hinted?: string | null;
  because?: ReadonlySet<string>;
  won?: boolean;
  /** The board of the guide, with smaller digits. */
  small?: boolean;
}

const NONE: ReadonlySet<string> = new Set();

/** The board alone, also used by the guide. */
export function Grid({ puzzle, board, selected = null, onSelect, onKey, wrong = NONE, hinted = null, because = NONE, won, small }: GridProps) {
  const { size, givens } = puzzle;
  const { boxRows, boxCols, peers } = shapeOf(size);
  const conflicts = conflictsOf(puzzle, board.digits).cells;
  const chosen = selected === null ? 0 : board.digits[selected];
  const near = new Set(selected === null ? [] : peers[selected]);
  const digitSize = small ? "text-lg" : size === 9 ? "text-2xl" : size === 6 ? "text-3xl" : "text-4xl";

  return (
    <div className="rounded-2xl border-2 border-dusk bg-night p-1 shadow-press-dark">
      <div className="grid select-none overflow-hidden rounded-xl" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
        {board.digits.map((digit, i) => {
          const row = Math.floor(i / size);
          const col = i % size;
          const key = placeKey(i);
          const bad = conflicts.has(i) || wrong.has(key);
          const label = [
            text.cell(row + 1, col + 1),
            digit || text.empty,
            givens[i] > 0 && text.given,
            board.notes[i] > 0 && text.notes(digitsOf(board.notes[i]).join(" ")),
            bad && text.wrong,
            hinted === key && text.hinted,
            because.has(key) && text.because,
          ];
          return (
            <button
              key={key}
              type="button"
              data-cell={i}
              aria-label={label.filter(Boolean).join(", ")}
              aria-pressed={onSelect ? selected === i : undefined}
              tabIndex={onSelect && (selected ?? 0) !== i ? -1 : 0}
              onClick={() => onSelect?.(i)}
              onKeyDown={(event) => onKey?.(event, i)}
              className={cn(
                "idle-piece play-focus relative flex aspect-square touch-manipulation items-center justify-center font-title font-semibold tabular-nums focus-visible:z-10",
                // Thin lines between cells, thick ones between boxes.
                col > 0 && (col % boxCols === 0 ? "border-l-3 border-l-night" : "border-l border-l-night/25"),
                row > 0 && (row % boxRows === 0 ? "border-t-3 border-t-night" : "border-t border-t-night/25"),
                selected === i
                  ? "bg-sunlight text-night"
                  : bad
                    ? "bg-red-700 text-mist"
                    : chosen && digit === chosen
                      ? "bg-moonlight text-night"
                      : near.has(i)
                        ? "bg-game-sudoku-soft text-night"
                        : givens[i] > 0
                          ? "bg-haze text-night"
                          : "bg-mist text-game-sudoku-ink",
                because.has(key) && "outline-2 -outline-offset-4 outline-night outline-dashed",
                hinted === key && "outline-3 -outline-offset-3 outline-night",
                digitSize,
              )}
              style={beat((row + col) % 9)}
            >
              {digit > 0 ? (
                <span key={digit} className={won ? "animate-hop" : givens[i] ? undefined : "animate-pop"} style={won ? { animationDelay: `${(row + col) * 40}ms` } : undefined}>
                  {digit}
                </span>
              ) : (
                board.notes[i] > 0 && (
                  <span aria-hidden className="grid size-full grid-cols-3 content-center justify-items-center font-play text-[0.6rem] leading-3 font-bold text-night">
                    {Array.from({ length: size }, (_, d) => (
                      <span key={d}>{board.notes[i] & bit(d + 1) ? d + 1 : ""}</span>
                    ))}
                  </span>
                )
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const PAD = "play-focus flex min-h-12 touch-manipulation items-center justify-center rounded-xl shadow-press-dark transition active:translate-y-1 active:shadow-none aria-disabled:opacity-40";

/** The player's board: pick a cell, then a digit. With notes on, the digit becomes a small note. */
export function PlayBoard({ puzzle, board, onMove, wrong, hinted, because, won }: BoardProps<SudokuLevelPuzzle, SudokuBoard, SudokuMove>) {
  const { size, givens } = puzzle;
  const [selected, setSelected] = useState<number | null>(null);
  const [noting, setNoting] = useState(false);
  const open = selected !== null && givens[selected] === 0;

  const enter = (cell: number, digit: number) => {
    if (givens[cell]) return;
    onMove(noting && digit ? { cell, note: digit } : { cell, digit });
  };

  const onKey = (event: KeyboardEvent, cell: number) => {
    const step = { ArrowUp: -size, ArrowDown: size, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step !== undefined) {
      event.preventDefault();
      const next = cell + step;
      // Left and right stay on their row.
      if (next < 0 || next >= size * size || (Math.abs(step) === 1 && Math.floor(next / size) !== Math.floor(cell / size))) return;
      setSelected(next);
      event.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-cell="${next}"]`)?.focus();
    } else if (/^[1-9]$/.test(event.key) && Number(event.key) <= size) enter(cell, Number(event.key));
    else if (["Backspace", "Delete", "0"].includes(event.key)) enter(cell, 0);
    else if (event.key.toLowerCase() === "n") setNoting((on) => !on);
  };

  // How many of each digit are on the board: a digit that is complete needs no more.
  const used = (digit: number) => board.digits.filter((d) => d === digit).length;

  return (
    <div className="flex flex-col gap-3">
      <Grid
        puzzle={puzzle}
        board={board}
        selected={won ? null : selected}
        onSelect={setSelected}
        onKey={onKey}
        wrong={wrong}
        hinted={hinted}
        because={because}
        won={won}
      />
      <div role="group" aria-label={text.pad} className={cn("grid gap-1.5", size === 4 ? "grid-cols-6" : size === 6 ? "grid-cols-4" : "grid-cols-6")}>
        {Array.from({ length: size }, (_, i) => i + 1).map((digit) => (
          <button
            key={digit}
            type="button"
            aria-disabled={!open}
            onClick={() => open && enter(selected, digit)}
            className={cn(PAD, "bg-mist font-title text-2xl font-semibold text-night", used(digit) >= size && "bg-haze/40 text-mist")}
          >
            {digit}
          </button>
        ))}
        <button type="button" aria-label={text.erase} title={text.erase} aria-disabled={!open} onClick={() => open && enter(selected, 0)} className={cn(PAD, "bg-dusk")}>
          <Eraser className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          aria-label={text.note}
          title={text.note}
          aria-pressed={noting}
          onClick={() => setNoting((on) => !on)}
          className={cn(PAD, noting ? "bg-sunlight text-night" : "bg-dusk", size === 9 && "col-span-2 gap-2 text-sm font-bold")}
        >
          <Pencil className="size-5" aria-hidden />
          {size === 9 && text.note}
        </button>
      </div>
    </div>
  );
}
