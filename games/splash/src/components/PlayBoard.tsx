"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Redo2, Undo2 } from "lucide-react";
import { cn } from "@game-center/ui/cn";
import type { BoardProps } from "@game-center/ui/game";
import { outline, squares } from "../lib/outline";
import type { SplashBoard, SplashMove } from "../lib/rules";
import { areasOf, type SplashPuzzle } from "../lib/splash";
import { MOTIFS, Motif, usePatterns } from "@game-center/ui/components/ui/Motif";

/** Every color has a mark too, shown when the player turns on color patterns in the settings. */
const PAINTS = [
  { name: "yellow", fill: "fill-sunlight", back: "bg-sunlight" },
  { name: "blue", fill: "fill-moonlight", back: "bg-moonlight" },
  { name: "pink", fill: "fill-game-kings", back: "bg-game-kings" },
  { name: "green", fill: "fill-game-shikaku", back: "bg-game-shikaku" },
  { name: "purple", fill: "fill-game-trio", back: "bg-game-trio" },
];

export function Canvas({ puzzle, cells, marked, onPick }: { puzzle: SplashPuzzle; cells: number[]; marked?: ReadonlySet<string>; onPick?: (cell: number) => void }) {
  const { width, height } = puzzle;
  const id = useId();
  const patterns = usePatterns();
  const board = useRef<SVGSVGElement>(null);
  /** The cell tapped by keyboard, whose area gets the focus back after areas merge. */
  const refocus = useRef<number | null>(null);
  const areas = areasOf(puzzle, cells).map((area) => ({ area, color: cells[area[0]], fill: squares(width, area), edge: outline(width, area) }));
  useEffect(() => {
    if (refocus.current === null) return;
    const index = areasOf(puzzle, cells).findIndex((area) => area.includes(refocus.current!));
    board.current?.querySelector<SVGElement>(`[data-area="${index}"]`)?.focus();
    refocus.current = null;
  }, [puzzle, cells]);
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
              onClick: () => onPick(area[0]),
              onKeyDown: (event: React.KeyboardEvent) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                refocus.current = area[0];
                onPick(area[0]);
              },
            })}
            className={cn("outline-none", onPick && "group cursor-pointer")}
          >
            <path d={fill} className={PAINTS[color].fill} />
            {patterns && <path d={fill} fill={`url(#${id}${color})`} />}
            <path d={edge} fill="none" strokeWidth="1.5" strokeLinecap="square" vectorEffect="non-scaling-stroke" className="stroke-night group-focus-visible:stroke-mist group-focus-visible:[stroke-width:4px]" />
          </g>
        );
      })}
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
