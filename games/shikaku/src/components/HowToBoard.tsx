import type { Box } from "../lib/reason";
import type { ShikakuMove } from "../lib/rules";
import { PlayBoard } from "./PlayBoard";

const NONE: ReadonlySet<string> = new Set();

/** A small piece of the real board, so the guide always looks like the game. */
export function Piece({ clues, boxes = [], hint, because = [] }: {
  /** Each number as [column, row, size], on a board of 3 by 2. */
  clues: [number, number, number][];
  boxes?: Box[];
  hint?: ShikakuMove;
  because?: [number, number][];
}) {
  return (
    <div className="w-32">
      <PlayBoard
        puzzle={{ width: 3, height: 2, clues: clues.map(([x, y, area]) => ({ x, y, area })) }}
        board={boxes}
        rules={{}}
        onMove={() => {}}
        wrong={NONE}
        hinted={null}
        hintMove={hint}
        because={new Set(because.map(([x, y]) => `${x}-${y}-1-1`))}
        won={false}
      />
    </div>
  );
}
