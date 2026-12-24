"use client";
import { type TrioPuzzle } from "../lib/generator";
import useGameBoard, {
  type UseGameBoardReturn,
} from "@game-center/ui/hooks/useGameBoard";
import { CardType } from "../lib/types";
import { StateProp } from "@game-center/ui/types";
import { useState } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type UseTrioBoardReturn = UseGameBoardReturn<TrioPuzzle, CardType> & {
  userTrios: StateProp<[CardType, CardType, CardType][]>;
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
export default function useTrioBoard(): UseTrioBoardReturn {
  const base = useGameBoard<TrioPuzzle, CardType>();
  const [userTrios, setUserTrios] = useState<[CardType, CardType, CardType][]>(
    [],
  );
  return {
    ...base,
    userTrios: { value: userTrios, setValue: setUserTrios },
  };
}
