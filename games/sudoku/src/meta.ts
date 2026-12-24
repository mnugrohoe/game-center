import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import SudokuLogo from "./components/Logo";

export const meta: GameMetadata = {
  id: "sudoku",
  name: "Sudoku",
  description: "Every row, column, and box holds each number once.",
  version: pkg.version,
  tags: ["puzzle", "logic", "grid-based", "numbers"],
  icon: SudokuLogo,
  rules: [
    "Fill the board so that every row, column, and box holds each number exactly once.",
    "The numbers given at the start never change.",
    "Notes are your own and never count.",
  ],
};
