/**
 * What a finger does to the line, as in the swap mode of the shared grid: one line that starts at number 1.
 * Pure, so that every case can be tested without a screen.
 */
import { neighbours, type TrailLevelPuzzle } from "./reason";

/** The line drawn to a cell next to its end, or null when it cannot go there. It ends at the last number. */
export function extend(puzzle: TrailLevelPuzzle, line: number[], cell: number): number[] | null {
  const head = line[line.length - 1];
  if (head === puzzle.numbers[puzzle.numbers.length - 1] || line.includes(cell)) return null;
  return neighbours(puzzle)[head].includes(cell) ? [...line, cell] : null;
}

/** The line rubbed out after one of its own cells. */
const cutTo = (line: number[], cell: number): number[] => line.slice(0, line.indexOf(cell) + 1);

/** A tap: on the line it cuts the line back to that cell, next to its end it draws one step. */
export function tap(puzzle: TrailLevelPuzzle, line: number[], cell: number): number[] {
  if (line.includes(cell)) return line[line.length - 1] === cell ? line : cutTo(line, cell);
  return extend(puzzle, line, cell) ?? line;
}

export interface Drag {
  /** The cells of the line, from number 1 to the end the finger draws with. */
  line: number[];
  /** The finger is past a wall or a full cell, so a diagonal move is not a cut corner. */
  stuck?: boolean;
}

/**
 * The finger entered a cell. A cell of the line cuts the line back to it. A line that cannot go there leaves its end
 * where it is, so it never gets a gap. A finger that cuts a corner goes through the cell it clipped, or else through
 * the only one of the two that works.
 */
export function dragTo(puzzle: TrailLevelPuzzle, drag: Drag, cell: number, clipped?: number): Drag {
  const { line } = drag;
  if (line.includes(cell)) return line[line.length - 1] === cell ? drag : { line: cutTo(line, cell) };
  const { width } = puzzle;
  const head = line[line.length - 1];
  const dx = (cell % width) - (head % width);
  const dy = Math.floor(cell / width) - Math.floor(head / width);
  if (Math.abs(dx) + Math.abs(dy) === 1) {
    const next = extend(puzzle, line, cell);
    return next ? { line: next } : { line, stuck: true };
  }
  if (drag.stuck || Math.abs(dx) !== 1 || Math.abs(dy) !== 1) return drag;

  const through = (via: number) => {
    const first = extend(puzzle, line, via);
    return first && extend(puzzle, first, cell);
  };
  const corners = [head + dx, head + dy * width];
  const meant = clipped !== undefined && corners.includes(clipped) ? through(clipped) : null;
  if (meant) return { line: meant };
  const open = corners.flatMap((via) => {
    const next = through(via);
    return next ? [next] : [];
  });
  return open.length === 1 ? { line: open[0] } : drag;
}
