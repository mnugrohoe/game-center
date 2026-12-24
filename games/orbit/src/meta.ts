import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import OrbitLogo from "./components/OrbitLogo";

export const meta: GameMetadata = {
  id: "orbit",
  name: "Orbit",
  description: "As many suns as moons in every line. Never three in a row.",
  version: pkg.version,
  tags: [
    "puzzle",
    "logic",
    "grid-based",
    "binary-puzzle",
    "constraint-satisfaction",
  ],
  icon: OrbitLogo,
  rules: [
    "Every row and column needs as many suns as moons.",
    "Never three of the same in a row.",
    "= joins equal cells, × joins different ones.",
  ],
};
