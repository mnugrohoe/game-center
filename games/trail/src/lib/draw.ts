/** What a finger does to the lines. Pure, so that every case can be tested without a screen. */
import { joinedTo, linkOf, needOf, type Link, type TrailLevelPuzzle } from "./reason";
import { refusal, type TrailBoard } from "./rules";

/** A tap on two neighbours: a line between them, or that line rubbed out when it is there already. */
export function toggle(puzzle: TrailLevelPuzzle, board: TrailBoard, from: number, to: number): TrailBoard {
  const link = linkOf(from, to);
  if (board.includes(link)) return board.filter((other) => other !== link);
  return refusal(puzzle, board, from, to) ? board : [...board, link];
}

export interface Drag {
  board: TrailBoard;
  /** The cell the line is being drawn from. */
  head: number;
  /** The links this drag drew itself. */
  drawn: ReadonlySet<Link>;
  /** The finger is past a wall or a full cell, so a diagonal move is not a cut corner. */
  stuck?: boolean;
}

/** One step to a neighbour, or null when the line cannot go there. */
function stepTo(puzzle: TrailLevelPuzzle, { board, head, drawn }: Drag, cell: number): Drag | null {
  const link = linkOf(head, cell);
  if (board.includes(link)) {
    // Going back over a line rubs it out. Going along a finished part of it only follows it.
    const openEnd = joinedTo(puzzle.width * puzzle.height, board)[head].length < needOf(puzzle, head);
    if (!openEnd && !drawn.has(link)) return { board, head: cell, drawn };
    return { board: board.filter((other) => other !== link), head: cell, drawn: new Set([...drawn].filter((other) => other !== link)) };
  }
  if (refusal(puzzle, board, head, cell)) return null;
  return { board: [...board, link], head: cell, drawn: new Set([...drawn, link]) };
}

/**
 * The finger entered a cell. A line that cannot go there leaves the head where it is, so it never gets a gap.
 * A finger that cuts a corner goes through the cell it clipped, or else through the only one of the two that works.
 */
export function dragTo(puzzle: TrailLevelPuzzle, drag: Drag, cell: number, clipped?: number): Drag {
  const { width } = puzzle;
  const dx = (cell % width) - (drag.head % width);
  const dy = Math.floor(cell / width) - Math.floor(drag.head / width);
  if (Math.abs(dx) + Math.abs(dy) === 1) return stepTo(puzzle, drag, cell) ?? { ...drag, stuck: true };
  if (drag.stuck || Math.abs(dx) !== 1 || Math.abs(dy) !== 1) return drag;

  const through = (via: number) => {
    const first = stepTo(puzzle, drag, via);
    return first && stepTo(puzzle, first, cell);
  };
  const corners = [drag.head + dx, drag.head + dy * width];
  const meant = clipped !== undefined && corners.includes(clipped) ? through(clipped) : null;
  if (meant) return meant;
  const open = corners.flatMap((via) => through(via) ?? []);
  return open.length === 1 ? open[0] : drag;
}
