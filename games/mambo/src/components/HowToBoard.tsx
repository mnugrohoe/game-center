import { ArrowRight } from "lucide-react";
import type { MamboCellValue, MamboConstraint } from "../types";
import { PlayBoard } from "./PlayBoard";

const NONE: ReadonlySet<string> = new Set();

/** One row of the real board, so the guide always looks like the game. The board itself marks what is wrong. */
export function Row({ cells, link, hinted, because = [] }: {
  cells: MamboCellValue[];
  /** Joins the two cells in the middle. */
  link?: MamboConstraint["type"];
  hinted?: number;
  because?: number[];
}) {
  const constraints: MamboConstraint[] = link ? [{ r1: 0, c1: 1, r2: 0, c2: 2, type: link }] : [];
  return (
    <div style={{ width: `${cells.length * 3}rem` }}>
      <PlayBoard
        puzzle={{ size: cells.length, grid: [cells.map((): MamboCellValue => 0)], constraints }}
        board={[cells]}
        rules={{}}
        onMove={() => {}}
        wrong={NONE}
        hinted={hinted === undefined ? null : `0-${hinted}`}
        because={new Set(because.map((c) => `0-${c}`))}
        won={false}
      />
    </div>
  );
}

/** What one cell does when it is tapped. */
export function TapCycle() {
  return (
    <div className="flex items-center gap-2 text-haze">
      <Row cells={[0]} />
      <ArrowRight className="size-5" aria-hidden />
      <Row cells={[1]} />
      <ArrowRight className="size-5" aria-hidden />
      <Row cells={[2]} />
    </div>
  );
}
