import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import TowerLogo from "./components/Logo";

export const meta: GameMetadata = {
  id: "tower",
  name: "Tower",
  description: "Find the hidden order of colors from the clues.",
  version: pkg.version,
  tags: ["puzzle", "logic", "deduction", "color-matching", "mastermind"],
  icon: TowerLogo,
  rules: [
    "Guess the order of the colors.",
    "Valid Position: how many colors are in the right place.",
    "Valid Color: how many colors are right but in the wrong place.",
    "Find the order before your guesses run out.",
  ],
};
