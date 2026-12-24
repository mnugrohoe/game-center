import { ArrowRight } from "lucide-react";
import { linkOf, type TrailLevelPuzzle } from "../lib/reason";
import { PlayBoard } from "./PlayBoard";

const NONE: ReadonlySet<string> = new Set();

/** A small piece of the real board, so the guide always looks like the game. The board itself marks what is wrong. */
export function Piece({ puzzle, cell = 2.5, line = [], hinted, because }: {
  puzzle: TrailLevelPuzzle;
  /** The width of one cell, in rem. */
  cell?: number;
  /** Runs of cells, each drawn as one line. */
  line?: number[][];
  hinted?: [number, number];
  because?: number;
}) {
  const links = line.flatMap((cells) => cells.slice(1).map((cell, i) => linkOf(cells[i], cell)));
  return (
    <div style={{ width: `${puzzle.width * cell}rem` }}>
      <PlayBoard
        puzzle={puzzle}
        board={links}
        rules={{}}
        onMove={() => {}}
        wrong={NONE}
        hinted={null}
        hintMove={hinted ? { add: [linkOf(...hinted)], remove: [] } : null}
        because={new Set(because === undefined ? [] : [String(because)])}
        won={false}
      />
    </div>
  );
}

/** A line before and after a finger goes over it. */
export function Draw({ puzzle }: { puzzle: TrailLevelPuzzle }) {
  return (
    <div className="flex items-center gap-2 text-haze">
      <Piece puzzle={puzzle} cell={2} line={[[0, 1, 2]]} />
      <ArrowRight className="size-5" aria-hidden />
      <Piece puzzle={puzzle} cell={2} line={[[0, 1]]} />
    </div>
  );
}
