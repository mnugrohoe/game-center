"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { cn } from "@game-center/ui/cn";
import { beat, localize, type BoardProps } from "@game-center/ui/game";
import { dragTo, toggle, type Drag } from "../lib/draw";
import { cellsOf, joinedTo, linkOf, piecesOf, type Link, type TrailLevelPuzzle } from "../lib/reason";
import { brokenOf, type TrailBoard, type TrailMove } from "../lib/rules";

const text = localize({
  en: {
    place: (row: number, column: number) => `Row ${row}, column ${column}`,
    number: (n: number) => `number ${n}`,
    empty: "no line",
    to: (sides: string) => `line ${sides}`,
    sides: ["up", "left", "right", "down"],
    selected: "selected",
    wrong: "wrong",
    hinted: "hint",
    because: "reason for the hint",
  },
});

/** How near the middle of a cell the finger must be to enter it, so that cutting a corner enters nothing. */
const REACH = 0.4;

const moveTo = (before: TrailBoard, after: TrailBoard): TrailMove => ({
  add: after.filter((link) => !before.includes(link)),
  remove: before.filter((link) => !after.includes(link)),
});

/** A drag draws from cell to cell; going back over a line rubs it out. The board above only shows the draft. */
function useDrag(puzzle: TrailLevelPuzzle, board: TrailBoard, onMove: (move: TrailMove) => void, onStart: () => void) {
  const [draft, setDraft] = useState<TrailBoard | null>(null);
  const drag = useRef<(Drag & { x: number; y: number; clipped?: number }) | null>(null);
  const dragged = useRef(false);

  /** The cell under a point, and how far from its middle the point is. */
  const cellAt = (event: PointerEvent<HTMLElement>, x: number, y: number) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [fx, fy] = [((x - box.left) / box.width) * puzzle.width, ((y - box.top) / box.height) * puzzle.height];
    if (fx < 0 || fy < 0 || fx >= puzzle.width || fy >= puzzle.height) return null;
    return { cell: Math.floor(fy) * puzzle.width + Math.floor(fx), off: Math.max(Math.abs((fx % 1) - 0.5), Math.abs((fy % 1) - 0.5)) };
  };
  const stop = () => {
    drag.current = null;
    setDraft(null);
  };

  return {
    draft,
    /** True for the click that ends a drag. A key press also clicks, with detail 0. */
    isDrag: (detail: number) => dragged.current && detail > 0,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        dragged.current = false;
        const start = event.isPrimary && event.button === 0 ? cellAt(event, event.clientX, event.clientY) : null;
        drag.current = start && { x: event.clientX, y: event.clientY, head: start.cell, board, drawn: new Set<Link>() };
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const now = drag.current;
        if (!now) return;
        const { clientX, clientY } = event;
        // A fast finger jumps over cells, so look at the points in between too.
        const points = Math.ceil(Math.hypot(clientX - now.x, clientY - now.y) / 8);
        let next: Drag = now;
        let { clipped } = now;
        for (let i = 1; i <= points; i++) {
          const at = cellAt(event, now.x + ((clientX - now.x) * i) / points, now.y + ((clientY - now.y) * i) / points);
          if (!at) continue;
          if (at.cell === next.head) {
            // Back in the middle of its own cell, the finger starts over.
            if (next.stuck && at.off <= REACH) next = { ...next, stuck: false };
            continue;
          }
          // Near the edge of a cell it is only clipped, which tells which way a cut corner went.
          if (at.off > REACH) {
            clipped = at.cell;
            continue;
          }
          if (!dragged.current) {
            dragged.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            onStart();
          }
          next = dragTo(puzzle, next, at.cell, clipped);
          clipped = undefined;
        }
        const changed = next.board !== now.board;
        drag.current = { ...next, x: clientX, y: clientY, clipped };
        if (changed) setDraft(next.board);
      },
      onPointerUp() {
        const done = drag.current;
        stop();
        if (done && done.board !== board) {
          const move = moveTo(board, done.board);
          if (move.add.length > 0 || move.remove.length > 0) onMove(move);
        }
      },
      onPointerCancel: stop,
    },
  };
}

/** The player's board. Drag to draw, or tap a cell and then its neighbour; two taps on one cell rub its line out. */
export function PlayBoard({ puzzle, board, onMove, wrong, hintMove, because, won }: BoardProps<TrailLevelPuzzle, TrailBoard, TrailMove>) {
  const { width, height, numbers, walls } = puzzle;
  const [selected, setSelected] = useState<number | null>(null);
  // A drag forgets the tapped cell, so that a later tap next to it draws no surprise line.
  const { draft, isDrag, handlers } = useDrag(puzzle, board, onMove, () => setSelected(null));
  const shown = draft ?? board;
  const joined = joinedTo(width * height, shown);
  const broken = draft ? null : brokenOf(puzzle, board).cells;
  const hinted = new Set<Link>(hintMove ? [...hintMove.add, ...hintMove.remove] : []);
  const hintCells = new Set([...hinted].flatMap(cellsOf));
  // On a finished board the numbers hop in the order of the line.
  const along = won ? piecesOf(puzzle, board)[0].cells : [];
  const x = (cell: number) => (cell % width) + 0.5;
  const y = (cell: number) => Math.floor(cell / width) + 0.5;

  const tap = (cell: number) => {
    if (selected === cell) {
      const piece = piecesOf(puzzle, board).find((other) => other.cells.includes(cell))!;
      const remove = board.filter((link) => cellsOf(link).some((end) => piece.cells.includes(end)));
      if (remove.length > 0) onMove({ add: [], remove });
      return setSelected(null);
    }
    if (selected !== null) {
      const next = toggle(puzzle, board, selected, cell);
      if (next !== board) onMove(moveTo(board, next));
    }
    setSelected(cell);
  };

  return (
    <div className="rounded-2xl border-2 border-dusk bg-night p-1 shadow-press-dark">
      <div
        {...handlers}
        className="relative grid touch-none select-none"
        style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: width * height }, (_, cell) => {
          const number = numbers.indexOf(cell) + 1;
          const linked = joined[cell];
          const marked = linked.some((other) => wrong.has(linkOf(cell, other)));
          const sides = [cell - width, cell - 1, cell + 1, cell + width]
            .map((other, i) => linked.includes(other) && text.sides[i])
            .filter(Boolean);
          const label = [
            text.place(Math.floor(cell / width) + 1, (cell % width) + 1),
            number > 0 && text.number(number),
            sides.length > 0 ? text.to(sides.join(" and ")) : text.empty,
            selected === cell && text.selected,
            (broken?.has(cell) || marked) && text.wrong,
            hintCells.has(cell) && text.hinted,
            because.has(String(cell)) && text.because,
          ];
          return (
            <button
              key={cell}
              type="button"
              aria-label={label.filter(Boolean).join(", ")}
              onClick={(event) => !isDrag(event.detail) && tap(cell)}
              className="play-focus relative flex aspect-square items-center justify-center rounded-lg p-px"
            >
              <span
                className={cn(
                  "absolute inset-px rounded-lg border-2 border-transparent bg-dusk shadow-edge",
                  because.has(String(cell)) && "border-dashed border-mist",
                  selected === cell && "border-moonlight",
                )}
              />
              {number > 0 && (
                <span
                  className={cn("relative z-20 flex size-3/5 items-center justify-center", won ? "animate-hop" : "idle-piece")}
                  style={won ? ({ animationDelay: `${along.indexOf(cell) * 15}ms` } as CSSProperties) : beat((number - 1) * 3)}
                >
                  <span
                    className={cn(
                      "flex size-full items-center justify-center rounded-full font-title text-base font-semibold tabular-nums shadow-edge",
                      broken?.has(cell) ? "bg-red-700 text-mist" : "bg-mist text-night",
                    )}
                  >
                    {number}
                  </span>
                </span>
              )}
            </button>
          );
        })}
        {/* The lines and walls lie over the cells and under the numbers. */}
        <svg viewBox={`0 0 ${width} ${height}`} className="pointer-events-none absolute inset-0 z-10 size-full" aria-hidden>
          {shown.map((link) => {
            const [a, b] = cellsOf(link);
            const bad = wrong.has(link) || broken?.has(a);
            return (
              <line
                key={link}
                x1={x(a)}
                y1={y(a)}
                x2={x(b)}
                y2={y(b)}
                strokeWidth={0.32}
                strokeLinecap="round"
                className={cn("animate-trace", bad ? "stroke-red-400" : hinted.has(link) ? "stroke-moonlight" : "stroke-game-trail")}
                // A wrong link is also broken into dashes, so that it does not depend on color.
                strokeDasharray={bad ? "0.2 0.36" : undefined}
              />
            );
          })}
          {walls.map(([a, b]) => {
            // The side the two cells share, drawn across the way between them.
            const [mx, my] = [(x(a) + x(b)) / 2, (y(a) + y(b)) / 2];
            const [dx, dy] = x(a) !== x(b) ? [0, 0.42] : [0.42, 0];
            return (
              <line key={linkOf(a, b)} x1={mx - dx} y1={my - dy} x2={mx + dx} y2={my + dy} strokeWidth={0.14} strokeLinecap="round" className="stroke-sunlight" />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
