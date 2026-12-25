import type { PipesPuzzle } from "../lib/pipes";
import { LOCK } from "../lib/rules";
import { PlayBoard } from "./PlayBoard";

const NONE: ReadonlySet<string> = new Set();

/** A small piece of the real board, so the guide always looks like the game. */
export function Piece({ puzzle, locked = [], hinted, because = [] }: {
  puzzle: PipesPuzzle;
  locked?: number[];
  hinted?: number;
  because?: number[];
}) {
  return (
    <div className="pointer-events-none" style={{ width: `${puzzle.width * 3}rem` }} inert>
      <PlayBoard
        puzzle={puzzle}
        board={puzzle.pieces.map((mask, cell) => (locked.includes(cell) ? mask | LOCK : mask))}
        rules={{}}
        onMove={() => {}}
        wrong={NONE}
        hinted={hinted === undefined ? null : String(hinted)}
        because={new Set(because.map(String))}
        won={false}
      />
    </div>
  );
}
