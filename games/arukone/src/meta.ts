import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import ArukoneLogo from "./components/Logo";

export const meta: GameMetadata = {
  id: "arukone",
  name: "Arukone",
  description: "Draw one line through every cell, passing the numbers in order.",
  version: pkg.version,
  tags: ["puzzle", "logic", "grid-based", "path-finding", "nikoli"],
  icon: ArukoneLogo,
  rules: [
    "Draw a line from 1 to the last number, in order.",
    "The line passes every cell exactly once.",
    "You win when the line reaches the last number with no cell left empty.",
  ],
};
