import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import ShikakuLogo from "./components/Logo";

export const meta: GameMetadata = {
  id: "shikaku",
  name: "Shikaku",
  description: "Divide the grid into rectangles that match their numbers.",
  version: pkg.version,
  tags: ["puzzle", "logic", "grid-based", "nikoli", "math"],
  icon: ShikakuLogo,

  rules: [
    "Every rectangle holds exactly one number.",
    "The number is how many cells the rectangle has.",
    "The rectangles cover the whole grid and never overlap.",
  ],
};
