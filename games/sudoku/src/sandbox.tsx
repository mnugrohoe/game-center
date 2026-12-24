"use client";

import { Sandbox } from "@game-center/ui/sandbox";
import { effort, make, params, presets, report } from "./lib/sandbox";
import { sudoku } from "./play";

export default function SudokuSandbox() {
  return <Sandbox def={{ game: sudoku, params, presets, make, effort, report }} />;
}
