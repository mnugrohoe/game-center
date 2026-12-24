import { decodeCard } from "../lib/levels";
import type { TrioBoard } from "../lib/rules";
import { PlayBoard } from "./PlayBoard";

const NONE: ReadonlySet<string> = new Set();

/** One row of the real board, so the guide always looks like the game. Card codes as in lib/levels.ts. */
export function Row({ cards, board, target, hinted = false }: {
  cards: [string, string, string];
  board?: Partial<TrioBoard>;
  target?: number;
  hinted?: boolean;
}) {
  return (
    <div className="w-56">
      <PlayBoard
        puzzle={{ cards: cards.map(decodeCard) }}
        board={{ picked: [], found: [], wrong: 0, last: null, ...board }}
        rules={{ target }}
        onMove={() => {}}
        wrong={NONE}
        hinted={hinted ? "0-1" : null}
        because={NONE}
        won={false}
      />
    </div>
  );
}
