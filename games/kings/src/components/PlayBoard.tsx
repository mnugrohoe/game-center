"use client";

import { useRef, useState, type PointerEvent } from "react";
import { cn } from "@game-center/ui/cn";
import { localize, type BoardProps, beat } from "@game-center/ui/game";
import { getRegionBorders } from "@game-center/puzzle-core/grid";
import { attacks, kingsOn, type Cell, type KingsLevelPuzzle, type Mark, type Marks } from "../lib/reason";
import { conflictsOf, placeKey, type KingsMove } from "../lib/rules";
import king from "../art/king.webp";
import cross from "../art/mark.webp";

/** Regions next to each other often have numbers next to each other, so those differ the most. */
const REGION_COLORS = ["#f7a8c4", "#8fe0c2", "#c9a7ff", "#ffd97a", "#9ccbff", "#ffa78a", "#ddd6ee", "#c5e384"];

const text = localize({
  en: {
    place: (row: number, column: number, region: number) => `Row ${row}, column ${column}, region ${region}`,
    marks: ["empty", "cross", "king"],
    blocked: "no king possible",
    wrong: "wrong",
    hinted: "hint",
    because: "reason for the hint",
  },
});

interface Stroke {
  mark: Mark;
  cells: Cell[];
}

/** A drag crosses out empty cells, or clears crosses when it starts on one. It never changes a king. */
function useStroke(board: Marks, onMove: (move: KingsMove) => void) {
  const [stroke, setStroke] = useState<Stroke | null>(null);
  const from = useRef<{ x: number; y: number; start: Cell } | null>(null);
  /** The drag so far. The state above only draws it. */
  const current = useRef<Stroke | null>(null);
  const dragged = useRef(false);

  const cellAt = (event: PointerEvent<HTMLElement>, x: number, y: number): Cell | null => {
    const box = event.currentTarget.getBoundingClientRect();
    const r = Math.floor(((y - box.top) / box.height) * board.length);
    const c = Math.floor(((x - box.left) / box.width) * board[0].length);
    return board[r]?.[c] === undefined ? null : [r, c];
  };
  const stop = () => {
    from.current = null;
    current.current = null;
    setStroke(null);
  };

  return {
    stroke,
    /** True for the click that ends a drag. A key press also clicks, with detail 0. */
    isDrag: (detail: number) => dragged.current && detail > 0,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        dragged.current = false;
        const start = event.isPrimary && event.button === 0 ? cellAt(event, event.clientX, event.clientY) : null;
        from.current = start && { x: event.clientX, y: event.clientY, start };
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const last = from.current;
        if (!last) return;
        const { clientX, clientY } = event;
        const { start } = last;
        // A fast finger jumps over cells, so look at the points in between too.
        const points = Math.ceil(Math.hypot(clientX - last.x, clientY - last.y) / 8);
        const passed = Array.from({ length: points }, (_, i) => (i + 1) / points).flatMap((part) => {
          const cell = cellAt(event, last.x + (clientX - last.x) * part, last.y + (clientY - last.y) * part);
          return cell ? [cell] : [];
        });
        last.x = clientX;
        last.y = clientY;
        if (!current.current) {
          if (passed.every((cell) => placeKey(cell) === placeKey(start))) return;
          dragged.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          current.current = { mark: board[start[0]][start[1]] === 1 ? 0 : 1, cells: [] };
          passed.unshift(start);
        }
        const { mark, cells } = current.current;
        const next = [...cells];
        for (const cell of passed) {
          const fits = board[cell[0]][cell[1]] === (mark === 1 ? 0 : 1);
          if (fits && !next.some((other) => placeKey(other) === placeKey(cell))) next.push(cell);
        }
        if (next.length === cells.length && cells.length > 0) return;
        current.current = { mark, cells: next };
        setStroke(current.current);
      },
      onPointerUp() {
        const done = current.current;
        stop();
        if (done && done.cells.length > 0) onMove(done);
      },
      onPointerCancel: stop,
    },
  };
}

/** The player's board. A tap goes empty, cross, king, empty; a drag crosses out. */
export function PlayBoard({ puzzle, board, onMove, wrong, hintMove, because, won }: BoardProps<KingsLevelPuzzle, Marks, KingsMove>) {
  const { regions } = puzzle;
  const { stroke, isDrag, handlers } = useStroke(board, onMove);
  const kings = kingsOn(board);
  const conflicts = conflictsOf(puzzle, board).kings;
  const hinted = new Set(hintMove?.cells.map(placeKey));
  const drawn = new Set(stroke?.cells.map(placeKey));

  return (
    <div className="rounded-2xl border-2 border-dusk bg-night p-1 shadow-press-dark">
      <div
        {...handlers}
        className="grid touch-none select-none"
        style={{ gridTemplateColumns: `repeat(${regions[0].length}, minmax(0, 1fr))` }}
      >
        {board.map((row, r) =>
          row.map((saved, c) => {
            const cell: Cell = [r, c];
            const place = placeKey(cell);
            const mark = stroke && drawn.has(place) ? stroke.mark : saved;
            const edge = getRegionBorders(regions, r, c);
            const blocked = mark === 0 && kings.some((king) => attacks(puzzle, king, cell));
            const conflict = conflicts.has(place);
            const marked = wrong.has(place);
            const label = [
              text.place(r + 1, c + 1, regions[r][c] + 1),
              text.marks[mark],
              blocked && text.blocked,
              (conflict || marked) && text.wrong,
              hinted.has(place) && text.hinted,
              because.has(place) && text.because,
            ];
            return (
              <button
                key={place}
                type="button"
                aria-label={label.filter(Boolean).join(", ")}
                onClick={(event) => !isDrag(event.detail) && onMove({ cells: [cell], mark: ((mark + 1) % 3) as Mark })}
                className={cn(
                  "idle-piece play-focus relative aspect-square border-night/15 bg-clip-padding p-0.5 focus-visible:z-10",
                  edge.top ? "border-t-2 border-t-night" : "border-t-0",
                  edge.left ? "border-l-2 border-l-night" : "border-l-0",
                  edge.bottom ? "border-b-2 border-b-night" : "border-b",
                  edge.right ? "border-r-2 border-r-night" : "border-r",
                  // The lower edge of a region shows, like the pieces of a toy.
                  edge.bottom && "shadow-block",
                  edge.top && edge.left && "rounded-tl-xl",
                  edge.top && edge.right && "rounded-tr-xl",
                  edge.bottom && edge.left && "rounded-bl-xl",
                  edge.bottom && edge.right && "rounded-br-xl",
                )}
                style={{ backgroundColor: REGION_COLORS[regions[r][c]], ...beat(regions[r][c] * 3) }}
              >
                <span
                  className={cn(
                    "flex size-full items-center justify-center rounded-lg border-2 border-transparent",
                    because.has(place) && "border-dashed border-night",
                    hinted.has(place) && "border-night bg-mist",
                    // The delay lets a tap pass through "king" on the way to "empty".
                    conflict && "animate-shake border-red-700 bg-red-400 transition-colors delay-500",
                    marked && "border-red-700 bg-red-400",
                  )}
                  style={conflict ? { animationDelay: "500ms" } : undefined}
                >
                  {mark === 2 && (
                    // eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file
                    <img
                      key={won ? "won" : "king"}
                      src={king.src}
                      alt=""
                      // Larger than its box: the image has room around the crown.
                      className={cn("size-full scale-125", won ? "animate-hop" : "animate-crown")}
                      style={won ? { animationDelay: `${r * 80}ms` } : undefined}
                    />
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file */}
                  {mark === 1 && <img src={cross.src} alt="" className="size-full opacity-75" />}
                  {blocked && <span className="size-1.5 rounded-full bg-night/45" />}
                </span>
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
