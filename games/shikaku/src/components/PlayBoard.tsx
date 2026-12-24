"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { cn } from "@game-center/ui/cn";
import { localize, type BoardProps, beat } from "@game-center/ui/game";
import { boxKey, covers, overlaps, type Box, type ShikakuLevelPuzzle } from "../lib/reason";
import { faultOf, type ShikakuMove } from "../lib/rules";

/** They only tell rectangles apart: the color says nothing about whether a rectangle is right. */
const COLORS = ["#f7a8c4", "#8fe0c2", "#c9a7ff", "#ffc54a", "#9ccbff", "#ffa78a", "#7f8cf0"];
/** A finger that moves less than this is a tap, in pixels. */
const DRAG = 6;

const text = localize({
  en: {
    place: (row: number, column: number) => `Row ${row}, column ${column}`,
    number: (n: number) => `number ${n}`,
    inside: (w: number, h: number) => `in a rectangle of ${w} by ${h}`,
    wrong: "wrong",
    corner: "first corner",
    because: "reason for the hint",
    count: (w: number, h: number) => `${w} × ${h} = ${w * h}`,
  },
});

type Cell = [x: number, y: number];

const boxOf = ([ax, ay]: Cell, [bx, by]: Cell): Box => ({
  x: Math.min(ax, bx),
  y: Math.min(ay, by),
  w: Math.abs(ax - bx) + 1,
  h: Math.abs(ay - by) + 1,
});

/**
 * Drag from corner to corner to draw; tap a rectangle to remove it. With a keyboard, press Enter on one corner and
 * then on the other; pressing the same cell twice removes the rectangle there.
 */
function useDraw({ width, height }: ShikakuLevelPuzzle, board: Box[], onMove: (move: ShikakuMove) => void) {
  const [selection, setSelection] = useState<Box | null>(null);
  const [corner, setCorner] = useState<Cell | null>(null);
  const from = useRef<{ x: number; y: number; cell: Cell; end: Cell; dragged: boolean } | null>(null);

  /** The nearest cell, so that a finger past the edge still reaches the edge. */
  const cellAt = (event: PointerEvent<HTMLElement>): Cell => {
    const rect = event.currentTarget.getBoundingClientRect();
    const clamp = (value: number, size: number) => Math.min(size - 1, Math.max(0, Math.floor(value * size)));
    return [
      clamp((event.clientX - rect.left) / rect.width, width),
      clamp((event.clientY - rect.top) / rect.height, height),
    ];
  };
  const remove = ([x, y]: Cell) => {
    // An empty cell is left alone: any move would take the hint away.
    if (board.some((box) => covers(box, x, y))) onMove({ box: { x, y, w: 1, h: 1 }, remove: true });
  };
  const draw = (box: Box) => {
    if (box.w * box.h > 1) onMove({ box });
  };
  const stop = () => {
    from.current = null;
    setSelection(null);
  };

  return {
    selection,
    corner,
    press(cell: Cell) {
      if (!corner) return setCorner(cell);
      setCorner(null);
      if (corner[0] === cell[0] && corner[1] === cell[1]) remove(cell);
      else draw(boxOf(corner, cell));
    },
    cancelCorner: () => setCorner(null),
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (!event.isPrimary || event.button !== 0) return;
        const cell = cellAt(event);
        from.current = { x: event.clientX, y: event.clientY, cell, end: cell, dragged: false };
        event.currentTarget.setPointerCapture(event.pointerId);
        setCorner(null);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const start = from.current;
        if (!start || !event.isPrimary) return;
        start.dragged ||= Math.hypot(event.clientX - start.x, event.clientY - start.y) > DRAG;
        if (!start.dragged) return;
        start.end = cellAt(event);
        setSelection(boxOf(start.cell, start.end));
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        const start = from.current;
        if (!start || !event.isPrimary) return;
        stop();
        // A drag that comes back to its first cell is given up, and removes nothing.
        if (start.dragged) draw(boxOf(start.cell, start.end));
        else remove(start.cell);
      },
      onPointerCancel: stop,
    },
  };
}

export function PlayBoard({ puzzle, board, onMove, wrong, hintMove, because, won }: BoardProps<ShikakuLevelPuzzle, Box[], ShikakuMove>) {
  const { width, height, clues } = puzzle;
  const { selection, corner, press, cancelCorner, handlers } = useDraw(puzzle, board, onMove);
  const place = ({ x, y, w, h }: Box): CSSProperties => ({
    left: `${(x / width) * 100}%`,
    top: `${(y / height) * 100}%`,
    width: `${(w / width) * 100}%`,
    height: `${(h / height) * 100}%`,
  });
  const marking = selection ?? (corner && boxOf(corner, corner));

  return (
    <div className="relative rounded-2xl border-2 border-dusk bg-tray p-1 shadow-press-dark">
      {selection && (
        <p className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded-full bg-mist px-3 py-0.5 font-bold whitespace-nowrap text-night tabular-nums">
          {text.count(selection.w, selection.h)}
        </p>
      )}
      <div
        {...handlers}
        onKeyDown={(event) => event.key === "Escape" && cancelCorner()}
        className="relative touch-none select-none"
      >
        <div aria-hidden className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }}>
          {Array.from({ length: width * height }, (_, i) => {
            // No tile under a block: its corners would peek out around the block's.
            const x = i % width;
            const y = Math.floor(i / width);
            const covered = board.some((box) => x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h);
            return (
              <span key={i} className="aspect-square p-px">
                {!covered && <span className="block size-full rounded-md bg-tile" />}
              </span>
            );
          })}
        </div>
        <AnimatePresence>
        {board.map((box) => {
          const key = boxKey(box);
          const fault = faultOf(puzzle, box) !== null;
          const marked = wrong.has(key);
          return (
            <m.span
              key={key}
              aria-hidden
              className="pointer-events-none absolute p-px"
              style={place(box)}
              // A block springs up where it was drawn, and shrinks away when it is removed.
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.15 } }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
            >
              <span
                className={cn(
                  "block size-full rounded-lg shadow-block",
                  !fault && !marked && "idle-piece",
                  selection && overlaps(box, selection) && "opacity-40",
                  // The delay gives time to correct it before the board says so.
                  fault && "animate-shake bg-red-700! transition-colors delay-500",
                  marked && "bg-red-700!",
                  won && "animate-hop",
                )}
                style={{
                  backgroundColor: COLORS[(box.x * 3 + box.y * 5) % COLORS.length],
                  animationDelay: won ? `${box.y * 60}ms` : fault ? "500ms" : undefined,
                  ...beat(box.x + box.y),
                }}
              />
            </m.span>
          );
        })}
        </AnimatePresence>
        <div className="relative grid" style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }}>
          {Array.from({ length: width * height }, (_, i) => {
            const x = i % width;
            const y = Math.floor(i / width);
            const clue = clues.find((one) => one.x === x && one.y === y);
            const own = board.find((box) => covers(box, x, y));
            const bad = own !== undefined && (faultOf(puzzle, own) !== null || wrong.has(boxKey(own)));
            const explains = because.has(boxKey({ x, y, w: 1, h: 1 }));
            const label = [
              text.place(y + 1, x + 1),
              clue && text.number(clue.area),
              own && text.inside(own.w, own.h),
              bad && text.wrong,
              corner?.[0] === x && corner[1] === y && text.corner,
              explains && text.because,
            ];
            return (
              <button
                key={i}
                type="button"
                aria-label={label.filter(Boolean).join(", ")}
                // Pointers are handled above; a click without one comes from the keyboard.
                onClick={(event) => event.detail === 0 && press([x, y])}
                className="play-focus relative flex aspect-square items-center justify-center focus-visible:z-10"
              >
                <span
                  className={cn(
                    "flex size-4/5 items-center justify-center rounded-md border-2 border-transparent text-base font-bold tabular-nums",
                    explains && "border-dashed border-current",
                    // White on the red of a wrong rectangle, after the same delay.
                    // Light on the dark tile and on the red of a wrong rectangle, dark on a block.
                    own && !bad ? "text-night" : "text-mist",
                    bad && "transition-colors delay-500",
                  )}
                >
                  <span className={cn(clue && "idle-piece block")} style={beat(x + y)}>
                    {clue?.area}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        {hintMove && (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute rounded-lg border-4 border-mist",
              hintMove.remove && "border-dashed",
            )}
            style={place(hintMove.box)}
          />
        )}
        {marking && (
          <span aria-hidden className="pointer-events-none absolute rounded-lg border-3 border-mist bg-mist/25" style={place(marking)} />
        )}
      </div>
    </div>
  );
}
