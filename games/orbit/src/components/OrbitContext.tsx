"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from "react";
import useTimer, { UseTimerReturn } from "@game-center/ui/hooks/useTimer";

import useGenerator, { UseGeneratorReturn } from "@game-center/ui/hooks/useGenerator";
import useSolver, { UseSolverReturn } from "@game-center/ui/hooks/useSolver";
import useOrbitBoard, { UseOrbitBoardReturn } from "../hooks/useOrbitBoard";
import {
  checkOrbitComplete,
  ORBIT_TIERS,
  orbitGenerator,
  solveOrbit,
} from "../lib";
import { OrbitCellValue, OrbitPuzzle } from "../types";

// ---------------------------------------------------------------------------
// Context shape
// ---------------------------------------------------------------------------

interface OrbitContextValue {
  board: UseOrbitBoardReturn;
  generator: UseGeneratorReturn;
  timer: UseTimerReturn;
  isComplete: boolean;
  resetGame: () => void;
  generatePuzzle: (seedOverride?: number) => void;
  loadNextPuzzle: () => void;
  autoSolve: () => void;
  clearBoard: () => void;
  // FIX: Explicitly type the expected array structure matching what useSolver yields
  solver: UseSolverReturn<
    {
      grid: OrbitPuzzle["puzzle"];
      constraints: OrbitPuzzle["constraints"];
      size: OrbitPuzzle["size"];
    },
    OrbitCellValue[][]
  >;
}

const OrbitContext = createContext<OrbitContextValue | null>(null);

export function useOrbit() {
  const context = useContext(OrbitContext);
  if (!context) throw new Error("useOrbit must be used within a OrbitProvider");
  return context;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function levelGenerator(level: number): OrbitPuzzle {
  const puzzle = orbitGenerator.byLevel(level);
  if (!puzzle)
    throw new Error(`Failed to generate Orbit puzzle at level ${level}`);
  return puzzle;
}

function tierGenerator(tierIdx: number, seed: number): OrbitPuzzle {
  const puzzle = orbitGenerator.byTier(tierIdx, seed);
  if (!puzzle)
    throw new Error(`Failed to generate Orbit puzzle at tier ${tierIdx}`);
  return puzzle;
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------
export function OrbitProvider({ children }: { children: React.ReactNode }) {
  // ─── Core hooks ────────────────────────────────────────────────────────────
  const timer = useTimer();
  const generator = useGenerator();
  const board = useOrbitBoard();

  const {
    puzzle: { setValue: setPuzzle },
    playState: { setValue: setPlayState },
    customPuzzle: { value: customPuzzle, setValue: setCustomPuzzle },
    resetBoard,
  } = board;

  const { resetTimer, stopTimer } = timer;

  // ─── Completion check ──────────────────────────────────────────────────────
  const isComplete = useMemo(() => {
    if (!board.puzzle.value) return false;
    const complete = checkOrbitComplete(
      board.playState.value,
      board.puzzle.value,
    );
    return complete;
  }, [board.playState.value, board.puzzle.value]);

  useEffect(() => {
    if (isComplete) stopTimer();
  }, [isComplete, stopTimer]);

  // ─── onPuzzle: set puzzle + initialize moves grid ──────────────────────────
  const onPuzzle = useCallback(
    (puzzle: OrbitPuzzle) => {
      setPuzzle(puzzle);
      setPlayState(puzzle.puzzle);
    },
    [setPuzzle, setPlayState],
  );

  // ─── Solver ────────────────────────────────────────────────────────────────
  const OrbitSolver = useCallback(
    (puzzle: {
      grid: OrbitPuzzle["puzzle"];
      constraints: OrbitPuzzle["constraints"];
      size: OrbitPuzzle["size"];
    }) => solveOrbit(puzzle.grid, puzzle.constraints, puzzle.size),
    [],
  );

  const solver = useSolver(OrbitSolver);

  // ─── Shared reset (board + timer) ──────────────────────────────────────────
  const resetGame = useCallback(() => {
    resetBoard();
    resetTimer();
    solver.reset();
  }, [resetBoard, resetTimer, solver]);

  // ─── generatePuzzle ────────────────────────────────────────────────────────
  const generatePuzzle = useCallback(
    (seedOverride?: number) => {
      generator.generate({
        levelGenerator,
        tierGenerator,
        onPuzzle,
        onReset: resetGame,
        onError: () => solver.status.setValue("error"),
        seedOverride,
      });
    },
    [generator, onPuzzle, solver.status, resetGame],
  );

  // ─── loadNextPuzzle ────────────────────────────────────────────────────────
  const loadNextPuzzle = useCallback(() => {
    generator.loadNext({
      levelGenerator,
      tierGenerator,
      diffTiers: ORBIT_TIERS,
      onPuzzle,
      onReset: resetGame,
      onError: () => solver.status.setValue("error"),
    });
  }, [generator, onPuzzle, solver.status, resetGame]);

  // ─── autoSolve ─────────────────────────────────────────────────────────────
  const autoSolve = useCallback(() => {
    const puzzle = board.puzzle.value ?? customPuzzle;

    if (!puzzle?.size || !puzzle?.puzzle || !puzzle.constraints) {
      console.warn("[autoSolve] Rejected: Puzzle or grid is not initialized.");
      solver.status.setValue("error");
      return;
    }

    const { size, solution, puzzle: grid, constraints } = puzzle;

    if (solution) {
      solver.solution.setValue(solution);
      solver.status.setValue("done");
      solver.toggleVisibility();
      return;
    }

    solver.solve({ grid, size, constraints });
  }, [board.puzzle.value, customPuzzle, solver]);

  // ─── clearBoard ────────────────────────────────────────────────────────────
  const clearBoard = useCallback(() => {
    if (customPuzzle) {
      setCustomPuzzle({ ...customPuzzle, puzzle: [] });
      resetGame();
    }
    setPlayState(board.puzzle.value?.puzzle ?? []);
  }, [
    setPlayState,
    board.puzzle.value,
    customPuzzle,
    setCustomPuzzle,
    resetGame,
  ]);

  // ─── Context value ─────────────────────────────────────────────────────────
  const contextValue = useMemo<OrbitContextValue>(
    () => ({
      board,
      generator,
      timer,
      solver,
      isComplete,
      resetGame,
      generatePuzzle,
      loadNextPuzzle,
      autoSolve,
      clearBoard,
    }),
    [
      board,
      generator,
      timer,
      solver,
      isComplete,
      resetGame,
      generatePuzzle,
      loadNextPuzzle,
      autoSolve,
      clearBoard,
    ],
  );

  return (
    <OrbitContext.Provider value={contextValue}>
      {children}
    </OrbitContext.Provider>
  );
}
