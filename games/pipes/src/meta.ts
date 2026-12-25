import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import PipesLogo from "./components/Logo";

export const meta: GameMetadata = {
  id: "pipes",
  name: "Connect Pipe",
  description: "Turn the pipes until the water reaches every one.",
  version: pkg.version,
  tags: ["puzzle", "logic", "grid-based", "path-finding"],
  icon: PipesLogo,
  rules: [
    "Turn the pieces until the water from the source reaches every one.",
    "No pipe may end open.",
    "Every board has one solution and needs no guess.",
  ],
};
