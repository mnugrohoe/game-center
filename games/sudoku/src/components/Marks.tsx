import { cn } from "@game-center/ui/cn";
import type { LineKind, Marks } from "../lib/marks";

const LINES: Record<LineKind, string> = { whisper: "stroke-green-500", renban: "stroke-fuchsia-400", palindrome: "stroke-slate-500" };

/** What is drawn inside one cell, under its digit: lines, arrows, and the odd or even sign. */
export function CellMarks({ marks, size, cell }: { marks: Marks; size: number; cell: number }) {
  const row = Math.floor(cell / size);
  const col = cell % size;
  const toward = (other: number) => ({ x2: 50 + 50 * ((other % size) - col), y2: 50 + 50 * (Math.floor(other / size) - row) });
  const half = (cells: number[]) => {
    const at = cells.indexOf(cell);
    return [cells[at - 1], cells[at + 1]].filter((other) => other !== undefined);
  };
  const parity = marks.parity?.find((one) => one.cell === cell);
  const lines = marks.lines?.filter((line) => line.cells.includes(cell)) ?? [];
  const arrow = marks.arrows?.find((cells) => cells.includes(cell));
  if (!parity && lines.length === 0 && !arrow) return null;
  const tip = arrow && arrow.at(-1) === cell ? arrow.at(-2)! : null;
  return (
    <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full" fill="none">
      {/* Grey shapes: a circle for odd, a square for even. */}
      {parity && (parity.odd ? <circle cx={50} cy={50} r={36} className="fill-slate-500/35" /> : <rect x={16} y={16} width={68} height={68} className="fill-slate-500/35" />)}
      {lines.map((line) => (
        <g key={line.kind} className={LINES[line.kind]} strokeWidth={14} strokeLinecap="round" opacity={0.65}>
          {half(line.cells).map((other) => <line key={other} x1={50} y1={50} {...toward(other)} />)}
        </g>
      ))}
      {arrow && (
        <g className="stroke-slate-500" strokeWidth={6} strokeLinecap="round">
          {arrow[0] === cell ? (
            <>
              <circle cx={50} cy={50} r={40} />
              {/* The line starts at the rim of the circle. */}
              {half(arrow).map((other) => {
                const { x2, y2 } = toward(other);
                const long = Math.hypot(x2 - 50, y2 - 50);
                return <line key={other} x1={50 + (40 * (x2 - 50)) / long} y1={50 + (40 * (y2 - 50)) / long} x2={x2} y2={y2} />;
              })}
            </>
          ) : (
            half(arrow).map((other) => <line key={other} x1={50} y1={50} {...toward(other)} />)
          )}
          {tip !== null && (
            // The head points away from the cell before.
            <path
              d="M-14 -16L4 0L-14 16"
              transform={`translate(62 50) rotate(${(Math.atan2(row - Math.floor(tip / size), col - (tip % size)) * 180) / Math.PI} -12 0)`}
            />
          )}
        </g>
      )}
    </svg>
  );
}

/** The dots and signs on the line between two cells, over the whole board. */
export function EdgeMarks({ marks, size }: { marks: Marks; size: number }) {
  if (!marks.edges?.length) return null;
  const middle = (a: number, b: number) => ({ x: ((a % size) + (b % size) + 1) / 2, y: (Math.floor(a / size) + Math.floor(b / size) + 1) / 2 });
  return (
    <svg aria-hidden viewBox={`0 0 ${size} ${size}`} className="pointer-events-none absolute inset-0 size-full">
      {marks.edges.map(({ a, b, kind }) => {
        const { x, y } = middle(a, b);
        return kind === "white" || kind === "black" ? (
          <circle key={`${a}-${b}`} cx={x} cy={y} r={0.14} strokeWidth={0.04} className={cn("stroke-night", kind === "white" ? "fill-white" : "fill-night")} />
        ) : (
          <g key={`${a}-${b}`}>
            <circle cx={x} cy={y} r={0.17} className="fill-mist" />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={0.32} className="fill-night font-play font-bold">
              {kind.toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The clues outside the board, placed against the rows and columns. */
export function OutsideMarks({ marks, size }: { marks: Marks; size: number }) {
  return marks.outside?.map(({ side, at, value, points }) => {
    const centre = `${((at + 0.5) * 100) / size}%`;
    return (
      <span
        key={`${side}-${at}`}
        className={cn(
          "absolute font-play text-xs font-bold text-mist",
          side === "top" ? "-top-5 -translate-x-1/2" : side === "left" ? "right-full mr-2 -translate-y-1/2" : "left-full ml-2 -translate-y-1/2",
        )}
        style={side === "top" ? { left: centre } : { top: centre }}
      >
        {points === "down-left" && "↙"}
        {value}
        {points === "down-right" && "↘"}
      </span>
    );
  });
}
