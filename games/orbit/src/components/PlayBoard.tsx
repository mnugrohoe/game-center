"use client";

import { useState } from "react";
import { Equal, Moon, Sun, X } from "lucide-react";
import { cn } from "@game-center/ui/cn";
import { localize, type BoardProps, beat } from "@game-center/ui/game";
import { cellKey } from "@game-center/puzzle-core/cell";
import type { Grid, OrbitLevelPuzzle } from "../lib/reason";
import { placeKey, type OrbitMove } from "../lib/rules";
import { validateOrbitBoard } from "../lib/validation";
import type { OrbitCellValue, OrbitConstraint } from "../types";

const text = localize({
  en: {
    place: (row: number, column: number) => `Row ${row}, column ${column}`,
    values: ["empty", "sun", "moon"],
    given: "given",
    wrong: "wrong",
    hinted: "hint",
    because: "reason for the hint",
  },
});

/** The badge on the edge between two cells, placed in percent of the board. */
function Link({ link, rows, columns, broken }: { link: OrbitConstraint; rows: number; columns: number; broken: boolean }) {
  const Icon = link.type === "=" ? Equal : X;
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-10 flex size-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-mist text-night",
        broken && "bg-red-400 delay-500",
      )}
      style={{
        left: `${((link.c1 + link.c2 + 1) / 2 / columns) * 100}%`,
        top: `${((link.r1 + link.r2 + 1) / 2 / rows) * 100}%`,
      }}
    >
      <Icon className="size-3.5" strokeWidth={3.5} />
    </span>
  );
}

/** The player's board. A tap goes empty, sun, moon, empty. */
export function PlayBoard({ puzzle, board, onMove, wrong, hinted, because, won }: BoardProps<OrbitLevelPuzzle, Grid, OrbitMove>) {
  const { size, grid, constraints } = puzzle;
  /** The given cell that was tapped: it shakes to say it is fixed. */
  const [refused, setRefused] = useState<string | null>(null);
  const errors = validateOrbitBoard(board, constraints, size);
  const isBroken = ({ r1, c1, r2, c2, type }: OrbitConstraint): boolean => {
    const a = board[r1][c1];
    const b = board[r2][c2];
    return a !== 0 && b !== 0 && (type === "=") !== (a === b);
  };

  return (
    <div className="relative">
      <div className="grid" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
        {board.map((row, r) =>
          row.map((value, c) => {
            const key = cellKey({ x: r, y: c });
            const place = placeKey(r, c);
            const given = grid[r][c] !== 0;
            const error = errors.threeInRowCells.has(key) || errors.countErrorCells.has(key);
            const marked = wrong.has(place);
            const Icon = value === 1 ? Sun : Moon;
            const label = [
              text.place(r + 1, c + 1),
              text.values[value],
              given && text.given,
              (error || marked) && text.wrong,
              hinted === place && text.hinted,
              because.has(place) && text.because,
            ];
            return (
              <button
                key={place}
                type="button"
                aria-label={label.filter(Boolean).join(", ")}
                aria-disabled={given}
                onClick={() =>
                  given ? setRefused(place) : onMove({ r, c, v: ((value + 1) % 3) as OrbitCellValue })
                }
                className={cn(
                  "group play-focus aspect-square touch-manipulation rounded-2xl p-1",
                  given && "cursor-default",
                  won && "animate-hop",
                )}
                style={won ? { animationDelay: `${(r + c) * 40}ms` } : undefined}
              >
                <span
                  onAnimationEnd={() => given && setRefused(null)}
                  className={cn(
                    "flex size-full items-center justify-center rounded-xl border-2 border-transparent transition",
                    given ? "bg-night/70" : "bg-mist/15 group-hover:bg-mist/25 group-active:scale-90",
                    refused === place && "animate-shake",
                    because.has(place) && "border-dashed border-moonlight",
                    hinted === place && "border-moonlight",
                    // The delay lets a tap pass through "sun" on the way to "moon".
                    error && "border-red-400 delay-500",
                    marked && "border-red-400 bg-red-400/30",
                  )}
                >
                  {value !== 0 && (
                    <span className="idle-piece flex size-full items-center justify-center" style={beat(r + c)}>
                      <Icon
                        key={value}
                        aria-hidden
                        className={cn("size-3/5 fill-current", !given && "animate-pop", value === 1 ? "text-sunlight" : "text-moonlight")}
                      />
                    </span>
                  )}
                </span>
              </button>
            );
          }),
        )}
      </div>
      {constraints.map((link) => (
        <Link key={`${link.r1}-${link.c1}-${link.r2}-${link.c2}`} link={link} rows={board.length} columns={size} broken={isBroken(link)} />
      ))}
    </div>
  );
}
