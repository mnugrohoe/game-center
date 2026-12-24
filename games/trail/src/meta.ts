import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import TrailLogo from "./components/Logo";

export const meta: GameMetadata = {
  id: "trail",
  name: "Trail",
  description: "Draw one line through every cell, passing the numbers in order.",
  version: pkg.version,
  tags: ["puzzle", "logic", "grid-based", "path-finding"],
  icon: TrailLogo,
  rules: [
    "Draw one line from 1 to the last number, passing the numbers in order.",
    "The line passes every cell exactly once.",
    "The line cannot cross a wall.",
  ],
};
