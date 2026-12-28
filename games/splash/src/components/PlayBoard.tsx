"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Redo2, Undo2 } from "lucide-react";
import { cn } from "@game-center/ui/cn";
import type { BoardProps } from "@game-center/ui/game";
import { outline, squares } from "../lib/outline";
import type { SplashBoard, SplashMove } from "../lib/rules";
import { areasOf, ringsFrom, type SplashPuzzle } from "../lib/splash";
import { MOTIFS, Motif, usePatterns } from "@game-center/ui/components/ui/Motif";

/** Every color has a mark too, shown when the player turns on color patterns in the settings. */
const PAINTS = [
  { name: "yellow", fill: "fill-sunlight", back: "bg-sunlight" },
  { name: "blue", fill: "fill-moonlight", back: "bg-moonlight" },
  { name: "pink", fill: "fill-game-kings", back: "bg-game-kings" },
  { name: "green", fill: "fill-game-shikaku", back: "bg-game-shikaku" },
  { name: "purple", fill: "fill-game-trio", back: "bg-game-trio" },
];

/** How long the paint takes to reach the farthest cell from the tap, and in how many steps at most. */
const SPREAD_MS = 500;
const STEPS = 24;

/** The cell of an area nearest to the middle of the box around it: where the paint starts without a pointer. */
function middle(width: number, area: readonly number[]): number {
  const xs = area.map((cell) => cell % width);
  const ys = area.map((cell) => Math.floor(cell / width));
  const [x, y] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const far = (cell: number) => Math.hypot((cell % width) - x, Math.floor(cell / width) - y);
  return area.reduce((best, cell) => (far(cell) < far(best) ? cell : best));
}

export function Canvas({ puzzle, cells, marked, onPick }: { puzzle: SplashPuzzle; cells: number[]; marked?: ReadonlySet<string>; onPick?: (cell: number) => void }) {
  const { width, height } = puzzle;
  const id = useId();
  const patterns = usePatterns();
  const board = useRef<SVGSVGElement>(null);
  /** The cell tapped by keyboard, whose area gets the focus back after areas merge. */
  const refocus = useRef<number | null>(null);
  /** The last tap: the cell it landed on, and the board it was made on. */
  const [tap, setTap] = useState<{ cell: number; on: number[] } | null>(null);
  const [seen, setSeen] = useState(cells);
  /** A change of color under way: the board before it, and the cell the new paint floods from. */
  const [wash, setWash] = useState<{ id: number; before: number[]; from: number | null } | null>(null);
  if (seen !== cells) {
    setSeen(cells);
    if (seen.length === cells.length && seen.some((color, cell) => color !== cells[cell])) {
      // Undo, redo, Hint, and Auto-solve have no tap: the old paint fades.
      setWash({ id: (wash?.id ?? 0) + 1, before: seen, from: tap?.on === seen ? tap.cell : null });
      // A tap counts once: a Redo back to this board must not spread from it again.
      setTap(null);
    }
  }
  const areas = areasOf(puzzle, cells).map((area) => ({ area, color: cells[area[0]], fill: squares(width, area), edge: outline(width, area) }));
  useEffect(() => {
    if (refocus.current === null) return;
    const index = areasOf(puzzle, cells).findIndex((area) => area.includes(refocus.current!));
    board.current?.querySelector<SVGElement>(`[data-area="${index}"]`)?.focus();
    refocus.current = null;
  }, [puzzle, cells]);
  const changed = wash ? cells.flatMap((color, cell) => (color === wash.before[cell] ? [] : [cell])) : [];
  // The cells that change, in the paint they had.
  const old = PAINTS.flatMap(({ fill }, color) => {
    const had = changed.filter((cell) => wash!.before[cell] === color);
    return had.length > 0 ? [{ color, paint: fill, shape: squares(width, had) }] : [];
  });
  // Nothing changed for one render when a new change undoes the one under way.
  const from = changed.length > 0 ? (wash?.from ?? null) : null;
  const rings = from === null ? [] : ringsFrom(puzzle, changed, from);
  /** The rings of the flood, put together when there are more than a browser should animate one by one. */
  const each = Math.ceil(rings.length / STEPS);
  const steps = Array.from({ length: each ? Math.ceil(rings.length / each) : 0 }, (_, i) => squares(width, rings.slice(i * each, (i + 1) * each).flat()));
  /** Eases out: the steps come fast at the tap and slow down toward the end. */
  const delayOf = (step: number) => (steps.length > 1 ? SPREAD_MS * (1 - Math.sqrt(1 - step / (steps.length - 1))) : 0);
  const pick = (area: number[], cell: number) => {
    setTap({ cell, on: cells });
    onPick?.(area[0]);
  };
  /** A motif is a twelfth of the board wide, however fine the board. */
  const tile = width / 12;
  return (
    <svg ref={board} viewBox={`0 0 ${width} ${height}`} className="block w-full touch-manipulation overflow-hidden rounded-xl" role="group" aria-label="Board" shapeRendering="crispEdges">
      {patterns && <defs>
        {PAINTS.map(({ name }, i) => (
          <pattern key={name} id={`${id}${i}`} width={tile} height={tile} patternUnits="userSpaceOnUse">
            <path d={MOTIFS[i]} transform={`scale(${tile / 20})`} className="fill-none stroke-night/35" strokeWidth="2" strokeLinecap="round" />
          </pattern>
        ))}
      </defs>}
      {areas.map(({ area, color, fill, edge }, i) => {
        const [x, y] = [area[0] % width, Math.floor(area[0] / width)];
        return (
          <g
            key={area[0]}
            data-area={i}
            {...(onPick && {
              role: "button",
              tabIndex: 0,
              "aria-label": `${PAINTS[color].name} area of ${area.length} at row ${y + 1}, column ${x + 1}${area.some((cell) => marked?.has(String(cell))) ? ", marked" : ""}`,
              onClick: (event: React.MouseEvent) => {
                const box = board.current!.getBoundingClientRect();
                const x = Math.floor(((event.clientX - box.left) / box.width) * width);
                const y = Math.floor(((event.clientY - box.top) / box.height) * height);
                const cell = y * width + x;
                // A click without a pointer, as from a screen reader, has no place of its own; neither has one on a rim.
                pick(area, event.detail !== 0 && area.includes(cell) ? cell : middle(width, area));
              },
              onKeyDown: (event: React.KeyboardEvent) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                refocus.current = area[0];
                pick(area, middle(width, area));
              },
            })}
            className={cn("outline-none", onPick && "group cursor-pointer")}
          >
            <path d={fill} className={PAINTS[color].fill} />
            {patterns && <path d={fill} fill={`url(#${id}${color})`} />}
            {/* only the focus ring here; the borders are one path further down */}
            <path d={edge} fill="none" strokeWidth="4" strokeLinecap="square" vectorEffect="non-scaling-stroke" className="stroke-none group-focus-visible:stroke-mist" />
          </g>
        );
      })}
      {/* The board as it was, on top until the new color has flooded it from the tap, or until it has faded. */}
      {wash && (
        <g key={wash.id} aria-hidden className="pointer-events-none motion-reduce:hidden">
          <g className={from === null ? "animate-splash-fade" : undefined} onAnimationEnd={from === null ? () => setWash(null) : undefined}>
            {old.map(({ color, paint, shape }) => (
              <g key={color}>
                <path d={shape} className={paint} />
                {patterns && <path d={shape} fill={`url(#${id}${color})`} />}
              </g>
            ))}
          </g>
          {steps.map((fill, i) => (
            <g
              key={i}
              className="animate-splash"
              style={{ animationDelay: `${delayOf(i)}ms` }}
              onAnimationEnd={i === steps.length - 1 ? () => setWash(null) : undefined}
            >
              <path d={fill} className={PAINTS[cells[changed[0]]].fill} />
              {patterns && <path d={fill} fill={`url(#${id}${cells[changed[0]]})`} />}
            </g>
          ))}
        </g>
      )}
      {/*
        The borders between paints, soft rather than black (owner 2026-12-29). One path, so that a line two areas share
        is not twice as dark, and above the old paint, so that they hold still while the new one floods.
      */}
      <path d={areas.map(({ edge }) => edge).join("")} fill="none" strokeWidth="1.5" strokeLinecap="square" vectorEffect="non-scaling-stroke" className="pointer-events-none stroke-night/45" />
      {/* rings last, so that no neighbor paints over them: light on dark, to show on every paint */}
      {areas
        .filter(({ area }) => area.some((cell) => marked?.has(String(cell))))
        .map(({ area, edge }) => (
          <g key={area[0]} fill="none" strokeLinecap="square" className="pointer-events-none">
            <path d={edge} strokeWidth="5" vectorEffect="non-scaling-stroke" className="stroke-night" />
            <path d={edge} strokeWidth="2" vectorEffect="non-scaling-stroke" className="stroke-mist" />
          </g>
        ))}
    </svg>
  );
}

const PAD = "play-focus flex min-h-11 min-w-11 flex-1 items-center justify-center rounded-xl aria-disabled:cursor-not-allowed aria-disabled:opacity-40";

/** The board and its pad: pick a color, then tap an area. */
export function PlayBoard({ puzzle, board, onMove, wrong, hinted, won, history }: BoardProps<SplashPuzzle, SplashBoard, SplashMove>) {
  const [paint, setPaint] = useState(0);
  const patterns = usePatterns();
  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-2xl bg-night p-1">
        <Canvas
          puzzle={puzzle}
          cells={board.cells}
          marked={new Set(hinted === null ? wrong : [...wrong, hinted])}
          onPick={won ? undefined : (cell) => onMove({ cell, color: paint })}
        />
      </div>
      <div role="group" aria-label="Paint" className="flex gap-1.5">
        <button type="button" aria-label="Undo" title="Undo" aria-disabled={!history?.canUndo} onClick={() => history?.undo()} className={cn(PAD, "bg-dusk")}>
          <Undo2 className="size-5" aria-hidden />
        </button>
        {PAINTS.slice(0, puzzle.colors).map(({ name, back }, i) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={paint === i}
            onClick={() => setPaint(i)}
            className={cn(PAD, back, "border-4", paint === i ? "border-mist" : "border-transparent")}
          >
            {patterns && <Motif index={i} className="size-6" />}
          </button>
        ))}
        <button type="button" aria-label="Redo" title="Redo" aria-disabled={!history?.canRedo} onClick={() => history?.redo()} className={cn(PAD, "bg-dusk")}>
          <Redo2 className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
