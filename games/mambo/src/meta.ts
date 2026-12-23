import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import MamboLogo from "./components/MamboLogo";

export const meta: GameMetadata = {
  id: "mambo",
  name: "Mambo",
  description:
    "Fill the grid with suns and moons: equally many in every row and column, never three in a row, and true to every link between two cells.",
  version: pkg.version,
  tags: [
    "puzzle",
    "logic",
    "grid-based",
    "binary-puzzle",
    "constraint-satisfaction",
  ],
  icon: MamboLogo,
  rules: [
    "Every row and column has as many suns as moons.",
    "Never three of the same next to each other, across or down.",
    "Two cells joined by = are the same, two cells joined by × are different.",
  ],
};
