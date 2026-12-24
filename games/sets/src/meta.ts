import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import SetsLogo from "./components/Logo";

export const meta: GameMetadata = {
  id: "sets",
  name: "Sets",
  description: "Find three cards that are all the same or all different in every feature.",
  version: pkg.version,
  tags: ["puzzle", "logic", "pattern-recognition", "card-game", "math"],
  icon: SetsLogo,
  rules: [
    "Pick three cards.",
    "Compare number, shape, color, and filling.",
    "In each of the four, the cards must be all the same or all different.",
    "Find as many Sets as the level asks.",
  ],
};
