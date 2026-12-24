"use client";

import useGameBoard, {
  type UseGameBoardReturn,
} from "@game-center/ui/hooks/useGameBoard";
import type { OrbitCellValue, OrbitPuzzle } from "../types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type UseOrbitBoardReturn = UseGameBoardReturn<
  OrbitPuzzle,
  OrbitCellValue[]
>;

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Thin adapter over `useGameBoard`
 */
export default function useOrbitBoard(): UseOrbitBoardReturn {
  const base = useGameBoard<OrbitPuzzle, OrbitCellValue[]>();
  return {
    ...base,
  };
}
