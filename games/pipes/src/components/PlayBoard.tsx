"use client";

import { useRef, useState, type CSSProperties } from "react";
import { cn } from "@game-center/ui/cn";
import { Motif, usePatterns } from "@game-center/ui/components/ui/Motif";
import { beat, localize, type BoardProps } from "@game-center/ui/game";
import { SIDES, channels, pipeOf, turnsOf, waterOf, type PipesPuzzle, type Reach } from "../lib/pipes";
import { isLocked, maskOf, type PipesBoard, type PipesMove } from "../lib/rules";

const text = localize({
  en: {
    place: (row: number, column: number) => `Row ${row}, column ${column}`,
    open: (sides: string) => `open ${sides}`,
    sides: ["up", "right", "down", "left"],
    source: "water source",
    wet: "has water",
    dry: "dry",
    locked: "locked",
    wrong: "wrong",
    hinted: "hint",
    because: "reason for the hint",
  },
});

/** A press this long locks the piece instead of turning it. */
const HOLD_MS = 450;
/** Water takes this long through half a piece: first in to the middle, then out. */
const FLOW_MS = 60;
/** The turn of the tapped piece is seen before the water follows. */
const TURN_MS = 180;

/** Where a pipe leaves a cell 100 wide, in the order of SIDES. */
const ENDS = [[50, 0], [100, 50], [50, 100], [0, 50]];

const pathOf = (mask: number) => SIDES.map((side, i) => (mask & side ? `M50 50L${ENDS[i]}` : "")).join("");

/** The angle a piece has come to: it only ever turns forward. */
function useTurned(target: number, period: number) {
  const [angle, setAngle] = useState(target);
  const ahead = (((target - angle) % period) + period) % period;
  if (ahead !== 0) setAngle(angle + ahead);
  return angle + ahead;
}

/** A pipe is drawn as it started and rotated from there, so that a turn is seen as a turn, always clockwise. */
/** How one pipe of a bridge looks: a straight line or a bend from one side to the other. */
const bridgePath = (a: number[], b: number[]) => `M${a} Q50 50 ${b}`;

/** Two pipes that pass each other. The second is drawn over the first, with a rim that shows they do not meet. */
function Bridge({ start, water, delays, angle, locked }: { start: number; water: (Reach | undefined)[]; delays: number[]; angle: number; locked: boolean }) {
  const stroke = locked ? "stroke-sunlight" : "stroke-haze";
  return channels(start).map((open, channel) => {
    const ends = SIDES.flatMap((side, i) => (open & side ? [{ side, at: ENDS[i] }] : []));
    const d = bridgePath(ends[0].at, ends[1].at);
    const reach = water[channel];
    const inlet = reach && SIDES[(SIDES.indexOf(reach.from as 1) - angle / 90 + 4000) % 4];
    const [into, out] = ends[1].side === inlet ? [ends[1], ends[0]] : ends;
    return (
      <g key={channel}>
        <path d={d} fill="none" strokeWidth={42} className="stroke-night" />
        <path d={d} fill="none" strokeWidth={26} className={stroke} />
        <path d={d} fill="none" strokeWidth={12} className="stroke-night" />
        {reach && (
          <path
            d={bridgePath(into.at, out.at)}
            pathLength={1}
            strokeDasharray="1 1"
            fill="none"
            strokeWidth={26}
            className={cn("motion-safe:animate-flow", locked ? "stroke-sunlight" : "stroke-game-pipes")}
            style={{ animationDelay: `${delays[channel]}ms` }}
          />
        )}
      </g>
    );
  });
}

function Piece({ start, mask, water, second, delay, delaySecond, locked, source }: {
  start: number;
  mask: number;
  water?: Reach;
  /** The water in the second pipe of a bridge. */
  second?: Reach;
  delay: number;
  delaySecond: number;
  locked: boolean;
  source: boolean;
}) {
  const ways = turnsOf(start);
  const period = ways.length * 90;
  const target = ways.indexOf(mask) * 90;
  const angle = useTurned(target, period);
  const d = pathOf(start);
  const dead = (start & (start - 1)) === 0;
  // A locked pipe has its own color; full or hollow still says whether it has water.
  const fill = locked ? "fill-sunlight" : "fill-haze";
  const stroke = locked ? "stroke-sunlight" : "stroke-haze";
  const waterFill = locked ? "fill-sunlight" : "fill-game-pipes";
  const waterStroke = locked ? "stroke-sunlight" : "stroke-game-pipes";
  /** The side the water comes in by, seen on the piece as it started. */
  const inlet = water && SIDES[(SIDES.indexOf(water.from) - angle / 90 + 4000) % 4];
  const after = (ms: number) => ({ animationDelay: `${delay + ms}ms` });

  if (channels(start).length > 1) {
    return (
      <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
        <g className="origin-center transition-transform duration-200 motion-reduce:transition-none" style={{ transform: `rotate(${angle}deg)` }}>
          <Bridge start={start} water={[water, second]} delays={[delay, delaySecond]} angle={angle} locked={locked} />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 100 100" className="size-full overflow-visible" aria-hidden>
      <g className="origin-center transition-transform duration-200 motion-reduce:transition-none" style={{ transform: `rotate(${angle}deg)` }}>
        <path d={d} fill="none" strokeWidth={30} strokeLinejoin="round" className={stroke} />
        {/* The joint, so that no notch shows where the arms meet. */}
        <circle cx={50} cy={50} r={15} className={fill} />
        {/* A dry pipe is hollow, so that it differs from a full one by more than color. */}
        <path d={d} fill="none" strokeWidth={14} className="stroke-night" />
        <circle cx={50} cy={50} r={7} className="fill-night" />
        {dead && !source && <circle cx={50} cy={50} r={22} strokeWidth={8} className={cn("fill-night", stroke)} />}
        {/* The water fills the pipe: along the arm it comes in by, then out of the middle. */}
        {water && (
          <>
            {SIDES.map((side, i) => {
              if (!(start & side)) return null;
              const into = side === inlet;
              const [x, y] = ENDS[i];
              return (
                <path
                  key={side}
                  d={into ? `M${x} ${y}L50 50` : `M50 50L${x} ${y}`}
                  pathLength={1}
                  strokeDasharray="1 1"
                  fill="none"
                  strokeWidth={30}
                  className={cn("motion-safe:animate-flow", waterStroke)}
                  style={after(into ? 0 : FLOW_MS)}
                />
              );
            })}
            <circle cx={50} cy={50} r={dead && !source ? 26 : 15} className={cn("motion-safe:animate-soak", waterFill)} style={after(FLOW_MS)} />
          </>
        )}
      </g>
      {source && <rect x={24} y={24} width={52} height={52} rx={10} strokeWidth={10} className="fill-game-pipes stroke-mist" />}
    </svg>
  );
}

/** The player's board. A tap turns a piece; a long press, a right click, or the L key locks it. */
export function PlayBoard({ puzzle, board, onMove, wrong, hinted, because, won }: BoardProps<PipesPuzzle, PipesBoard, PipesMove>) {
  const patterns = usePatterns();
  const { width, pieces, source } = puzzle;
  const water = waterOf(puzzle, board.map(maskOf));
  // When each wet pipe started to fill. Only pieces the water newly reaches wait their turn, one after another.
  const reached = [...water.keys()].sort((a, b) => a - b).join();
  const [flow, setFlow] = useState(() => ({ reached, delays: new Map([...water].map(([cell, { depth }]) => [cell, depth * 2 * FLOW_MS])) }));
  if (flow.reached !== reached) {
    const fresh = [...water].filter(([cell]) => !flow.delays.has(cell));
    const first = Math.min(...fresh.map(([, { depth }]) => depth));
    const delays = new Map(
      [...water].map(([cell, { depth }]) => [cell, flow.delays.get(cell) ?? TURN_MS + (depth - first) * 2 * FLOW_MS]),
    );
    setFlow({ reached, delays });
  }
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The press that already locked: its click must not turn. */
  const held = useRef(false);
  const touch = useRef(false);
  /** The locked piece that was just tapped, to shake it. */
  const [refused, setRefused] = useState<number | null>(null);

  const lock = (cell: number) => onMove({ cell, type: "lock" });
  const release = () => clearTimeout(hold.current);

  return (
    // Dashed edges in the water's color: a pipe that leaves here comes in on the other side.
    <div className={cn("rounded-2xl border-2 border-dusk bg-night p-1 shadow-press-dark", puzzle.wrap && "border-dashed border-game-pipes")}>
      <div className="grid touch-manipulation select-none" style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }}>
        {board.map((value, cell) => {
          const mask = maskOf(value);
          // on a finished board a lock no longer matters: the water is what is shown
          const locked = isLocked(value) && !won;
          const marked = wrong.has(String(cell));
          const label = [
            text.place(Math.floor(cell / width) + 1, (cell % width) + 1),
            channels(mask)
              .map((open) => text.open(SIDES.flatMap((side, i) => (open & side ? [text.sides[i]] : [])).join(" and ")))
              .join(", bridge, "),
            cell === source && text.source,
            water.has(pipeOf(cell)) || water.has(pipeOf(cell, 1)) ? text.wet : text.dry,
            locked && text.locked,
            marked && text.wrong,
            hinted === String(cell) && text.hinted,
            because.has(String(cell)) && text.because,
          ];
          return (
            <button
              key={cell}
              type="button"
              aria-label={label.filter(Boolean).join(", ")}
              onPointerDown={(event) => {
                touch.current = event.pointerType !== "mouse";
                held.current = false;
                release();
                if (event.button !== 0) return;
                hold.current = setTimeout(() => {
                  held.current = true;
                  lock(cell);
                }, HOLD_MS);
              }}
              onPointerUp={release}
              onPointerLeave={release}
              onPointerCancel={release}
              onContextMenu={(event) => {
                event.preventDefault();
                // on touch the long press has locked already
                if (!touch.current) lock(cell);
              }}
              onClick={(event) => {
                if (event.detail > 0 && held.current) return;
                if (locked) setRefused(cell);
                else onMove({ cell, type: "turn" });
              }}
              onAnimationEnd={() => refused === cell && setRefused(null)}
              onKeyDown={(event) => event.key.toLowerCase() === "l" && !event.repeat && !event.ctrlKey && !event.metaKey && lock(cell)}
              className={cn("play-focus relative aspect-square", refused === cell && "animate-shake")}
            >
              <span
                className={cn(
                  "absolute inset-px rounded-md border-2 border-transparent bg-tile/25",
                  locked && "border-sunlight/60 bg-dusk",
                  because.has(String(cell)) && "border-dashed border-mist",
                  hinted === String(cell) && "border-moonlight",
                  marked && "border-red-400 bg-red-700",
                )}
              />
              <span
                className={cn("relative block size-full", won ? "animate-hop" : "idle-piece")}
                style={won ? ({ animationDelay: `${((cell % width) + Math.floor(cell / width)) * 40}ms` } as CSSProperties) : beat((cell % width) + Math.floor(cell / width))}
              >
                <Piece start={pieces[cell]} mask={mask} water={water.get(pipeOf(cell))} second={water.get(pipeOf(cell, 1))} delay={flow.delays.get(pipeOf(cell)) ?? 0} delaySecond={flow.delays.get(pipeOf(cell, 1)) ?? 0} locked={locked} source={cell === source} />
                {/* a lock is yellow; with color patterns it has a dot as well */}
                {patterns && locked && <Motif index={0} className="absolute top-0 left-0 size-2/5 stroke-mist" />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
