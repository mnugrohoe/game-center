import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import KingsLogo from "./components/Logo";

export const meta: GameMetadata = {
  id: "kings",
  name: "Kings",
  description: "One king per row, column, and region. Kings never touch.",
  version: pkg.version,
  tags: ["puzzle", "logic", "grid-based", "chess-puzzle", "n-queens"],
  icon: KingsLogo,
  rules: [
    "Place one king in every row, column, and colored region.",
    "Kings never touch, not even at a corner.",
    "Only kings count. A cross is your own note.",
  ],
};
