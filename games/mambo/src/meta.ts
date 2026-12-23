import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import MamboLogo from "./components/MamboLogo";

export const meta: GameMetadata = {
  id: "mambo",
  name: "Mambo",
  description:
    "Fill the grid with as many suns as moons in every line, never three in a row.",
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
    "Every row and column needs as many suns as moons.",
    "Never three of the same in a row.",
    "= joins equal cells, × joins different ones.",
  ],
};
