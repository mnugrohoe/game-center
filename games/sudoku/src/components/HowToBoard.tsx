import { bit, type Spec } from "../lib/grid";
import { Grid } from "./PlayBoard";

/** A small 4×4 piece of the real board for the guide: rows of four characters, 0 for empty. */
export function Piece({ rows, givens = rows, notes, because = [], spec }: {
  /** The rules of a variant. */
  spec?: Omit<Spec, "size">;
  rows: string[];
  givens?: string[];
  /** By cell number: the digits noted there. */
  notes?: Record<number, number[]>;
  because?: number[];
}) {
  const digits = (lines: string[]) => [...lines.join("")].map(Number);
  const board = digits(rows);
  return (
    <div className="w-32">
      <Grid
        puzzle={{ ...spec, size: 4, givens: digits(givens) }}
        board={{
          digits: board,
          corner: board.map((_, i) => (notes?.[i] ?? []).reduce((mask, d) => mask | bit(d), 0)),
          center: board.map(() => 0),
          colors: board.map(() => 0),
        }}
        small
        because={new Set(because.map(String))}
      />
    </div>
  );
}
