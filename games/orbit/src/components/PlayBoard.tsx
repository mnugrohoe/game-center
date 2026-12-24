"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@game-center/ui/cn";
import { localize, type BoardProps, beat } from "@game-center/ui/game";
import { cellKey } from "@game-center/puzzle-core/cell";
import type { Grid, OrbitLevelPuzzle } from "../lib/reason";
import { placeKey, type OrbitMove } from "../lib/rules";
import { validateOrbitBoard } from "../lib/validation";
import type { OrbitCellValue, OrbitConstraint } from "../types";
import fixedBlock from "../art/fixed.webp";
import linkCross from "../art/link-cross.webp";
import linkEqual from "../art/link-equal.webp";
import openBlock from "../art/open.webp";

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
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-10 aspect-square max-w-6 -translate-x-1/2 -translate-y-1/2 rounded-full",
        broken && "ring-3 ring-red-400 delay-500",
      )}
      style={{
        width: `${42 / columns}%`,
        left: `${((link.c1 + link.c2 + 1) / 2 / columns) * 100}%`,
        top: `${((link.r1 + link.r2 + 1) / 2 / rows) * 100}%`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file */}
      <img src={(link.type === "=" ? linkEqual : linkCross).src} alt="" className="size-full" />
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
    <div className="rounded-2xl border-2 border-dusk bg-tray p-1 shadow-press-dark">
      <div className="relative">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {board.map((row, r) =>
            row.map((value, c) => {
              const key = cellKey({ x: r, y: c });
              const place = placeKey(r, c);
              const given = grid[r][c] !== 0;
              const error = errors.threeInRowCells.has(key) || errors.countErrorCells.has(key);
              const marked = wrong.has(place);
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
                    "group play-focus aspect-square touch-manipulation rounded-2xl",
                    given && "cursor-default",
                    won && "animate-hop",
                  )}
                  style={won ? { animationDelay: `${(r + c) * 40}ms` } : undefined}
                >
                  {/* A block from the art, what stands on it, and over both the marks of the board. */}
                  <span
                    onAnimationEnd={() => given && setRefused(null)}
                    className={cn("relative block size-full", refused === place && "animate-shake")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file */}
                    <img
                      src={(given ? fixedBlock : openBlock).src}
                      alt=""
                      className={cn("size-full transition", !given && "group-hover:brightness-110 group-active:scale-90")}
                    />
                    {value !== 0 && (
                      <span className="idle-piece absolute inset-0" style={beat(r + c)}>
                        {/* Flat, and apart by shape as well as by color. */}
                        <span key={value} className={cn("flex size-full items-center justify-center", !given && "animate-orbit-in")}>
                          {value === 1 ? (
                            <Sun className="size-3/5 fill-sunlight text-sunlight" strokeWidth={2.5} aria-hidden />
                          ) : (
                            <Moon className="size-3/5 fill-moonlight text-moonlight" aria-hidden />
                          )}
                        </span>
                      </span>
                    )}
                    <span
                      className={cn(
                        "absolute inset-1 rounded-lg border-2 border-transparent transition",
                        because.has(place) && "border-dashed border-moonlight",
                        hinted === place && "border-moonlight",
                        // The delay lets a tap pass through "sun" on the way to "moon".
                        error && "border-red-400 delay-500",
                        marked && "border-red-400 bg-red-400/30",
                      )}
                    />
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
    </div>
  );
}
