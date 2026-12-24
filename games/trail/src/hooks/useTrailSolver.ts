"use client";

import useSolver, { UseSolverReturn } from "@game-center/ui/hooks/useSolver";
import { solveTrail, SolveTrailProps } from "../lib/solver";
import { CellKey, PathSegment } from "@game-center/ui/components/ui/Grid";
import { useMemo } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type UseTrailSolverReturn = UseSolverReturn<
  SolveTrailProps,
  CellKey[]
> & {
  swapSegments: PathSegment[];
};

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
/**
 * Game-specific adapter for {@link useGameBoard}.
 *
 * Binds the generic puzzle and play state types used by Kings and
 * returns a fully typed board controller.
 *
 * @returns A typed game board controller for specific puzzles.
 */
export default function useTrailSolver(): UseTrailSolverReturn {
  const TrailSolver = ({ rows, cols, grid, walls }: SolveTrailProps) =>
    solveTrail({ rows, cols, grid, walls });

  const base = useSolver(TrailSolver);

  const swapSegments: PathSegment[] = useMemo(() => {
    const solution = base.solution.value;

    if (!solution || solution.length === 0) {
      return [];
    }

    return [
      {
        order: solution,
        colorMode: {
          type: "single",
          color: "var(--color-amber-700)",
        },
      },
    ];
  }, [base.solution.value]);

  return {
    ...base,
    swapSegments,
  };
}
