import { ArrowRight } from "lucide-react";
import type { Cell, Mark } from "../lib/reason";
import { PlayBoard } from "./PlayBoard";

const NONE: ReadonlySet<string> = new Set();

/** A small piece of the real board, so the guide always looks like the game. The board itself marks what is wrong. */
export function Piece({ regions, marks, hinted = [], because = [] }: {
  /** One string per row: a digit per cell for the region, and for the mark (0 empty, 1 cross, 2 king). */
  regions: string[];
  marks: string[];
  hinted?: Cell[];
  because?: Cell[];
}) {
  const digits = (rows: string[]) => rows.map((row) => [...row].map(Number));
  return (
    <div style={{ width: `${Math.max(regions[0].length * 2, 3.5)}rem` }}>
      <PlayBoard
        puzzle={{ size: regions.length, regions: digits(regions) }}
        board={digits(marks) as Mark[][]}
        rules={{}}
        onMove={() => {}}
        wrong={NONE}
        hinted={null}
        hintMove={{ cells: hinted, mark: 1 }}
        because={new Set(because.map((cell) => cell.join("-")))}
        won={false}
      />
    </div>
  );
}

/** What one cell does when it is tapped. */
export function TapCycle() {
  return (
    <div className="flex items-center gap-2 text-haze">
      <Piece regions={["0"]} marks={["0"]} />
      <ArrowRight className="size-5" aria-hidden />
      <Piece regions={["0"]} marks={["1"]} />
      <ArrowRight className="size-5" aria-hidden />
      <Piece regions={["0"]} marks={["2"]} />
    </div>
  );
}
