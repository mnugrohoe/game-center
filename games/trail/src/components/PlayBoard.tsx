"use client";

import { useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { cn } from "@game-center/ui/cn";
import { beat, localize, type BoardProps } from "@game-center/ui/game";
import { colorId, getInterpolatedHexColor } from "@game-center/ui/tokens";
import { dragTo, tap, type Drag } from "../lib/draw";
import { cellsOf, joinedTo, lineOf, linkOf, linksOf, type Link, type TrailLevelPuzzle } from "../lib/reason";
import { brokenOf, type TrailBoard, type TrailMove } from "../lib/rules";

const text = localize({
  en: {
    place: (row: number, column: number) => `Row ${row}, column ${column}`,
    number: (n: number) => `number ${n}`,
    empty: "no line",
    to: (sides: string) => `line ${sides}`,
    sides: ["up", "left", "right", "down"],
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

/** A drag starts on the line and draws from its end; going back over it rubs it out. The board above only shows the draft. */
function useDrag(puzzle: TrailLevelPuzzle, board: TrailBoard, onMove: (move: TrailMove) => void) {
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
        const line = lineOf(puzzle, board);
        const at = start ? line.indexOf(start.cell) : -1;
        drag.current = at < 0 ? null : { x: event.clientX, y: event.clientY, line: line.slice(0, at + 1) };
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
          if (at.cell === next.line[next.line.length - 1]) {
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
          }
          next = dragTo(puzzle, next, at.cell, clipped);
          clipped = undefined;
        }
        drag.current = { ...next, x: clientX, y: clientY, clipped };
        if (dragged.current) setDraft(linksOf(next.line));
      },
      onPointerUp() {
        const done = drag.current;
        stop();
        if (done && dragged.current) {
          const move = moveTo(board, linksOf(done.line));
          if (move.add.length > 0 || move.remove.length > 0) onMove(move);
        }
      },
      onPointerCancel: stop,
    },
  };
}

/**
 * The player's board. Drag from number 1 to draw, or tap the next cell; a tap on the line cuts it back to there.
 * The line runs from the color of number 1 to the color of the last number.
 */
export function PlayBoard({ puzzle, board, onMove, wrong, hintMove, because, won }: BoardProps<TrailLevelPuzzle, TrailBoard, TrailMove>) {
  const { width, height, numbers, walls } = puzzle;
  const gradientId = useId();
  const { draft, isDrag, handlers } = useDrag(puzzle, board, onMove);
  const shown = draft ?? board;
  const joined = joinedTo(width * height, shown);
  const broken = draft ? null : brokenOf(puzzle, board).cells;
  const hinted = new Set<Link>(hintMove ? [...hintMove.add, ...hintMove.remove] : []);
  const hintCells = new Set([...hinted].flatMap(cellsOf));
  // On a finished board the numbers hop in the order of the line.
  const line = lineOf(puzzle, shown);
  const along = won ? line : [];
  const x = (cell: number) => (cell % width) + 0.5;
  const y = (cell: number) => Math.floor(cell / width) + 0.5;

  const press = (cell: number) => {
    const move = moveTo(board, linksOf(tap(puzzle, lineOf(puzzle, board), cell)));
    if (move.add.length > 0 || move.remove.length > 0) onMove(move);
  };
  const last = numbers[numbers.length - 1];
  const colorOf = (cell: number) => colorId(`${cell % width}-${Math.floor(cell / width)}`).hex;
  const [from, to] = [colorOf(numbers[0]), colorOf(last)];
  // Each step keeps its color while the line grows: the ramp spans the whole board, not only what is drawn.
  const shade = (step: number) => getInterpolatedHexColor(step / (width * height - 1), from, to);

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
            (broken?.has(cell) || marked) && text.wrong,
            hintCells.has(cell) && text.hinted,
            because.has(String(cell)) && text.because,
          ];
          return (
            <button
              key={cell}
              type="button"
              aria-label={label.filter(Boolean).join(", ")}
              onClick={(event) => !isDrag(event.detail) && press(cell)}
              className="play-focus relative flex aspect-square items-center justify-center rounded-lg p-px"
            >
              <span
                className={cn(
                  "absolute inset-px rounded-lg border-2 border-transparent bg-dusk shadow-edge",
                  because.has(String(cell)) && "border-dashed border-mist",
                )}
                // Number 1 and the last number wear the two ends of the line's colors.
                style={cell === numbers[0] || cell === last ? { backgroundColor: colorOf(cell) } : undefined}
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
          {linksOf(line).map((link, step) => {
            const [a, b] = [line[step], line[step + 1]];
            const ends = { x1: x(a), y1: y(a), x2: x(b), y2: y(b), strokeLinecap: "round" as const };
            // A wrong or broken line is thin and dashed, so that it does not depend on color.
            if (wrong.has(link) || broken?.has(a)) {
              return <line key={link} {...ends} strokeWidth={0.32} strokeDasharray="0.2 0.36" className="animate-trace stroke-red-400" />;
            }
            const id = `${gradientId}-${step}`;
            return (
              <g key={link}>
                <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x(a)} y1={y(a)} x2={x(b)} y2={y(b)}>
                  <stop offset="0" stopColor={shade(step)} />
                  <stop offset="1" stopColor={shade(step + 1)} />
                </linearGradient>
                <line {...ends} stroke={`url(#${id})`} strokeWidth={0.6} className="animate-trace" />
                {hinted.has(link) && <line {...ends} strokeWidth={0.2} className="stroke-moonlight" />}
              </g>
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
