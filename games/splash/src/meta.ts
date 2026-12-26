import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import SplashLogo from "./components/Logo";

export const meta: GameMetadata = {
  id: "splash",
  name: "Splash",
  description: "Pour paint until the whole board is one color.",
  version: pkg.version,
  tags: ["puzzle", "logic", "grid-based"],
  icon: SplashLogo,
  rules: [
    "Pick a color, then tap an area to pour it in.",
    "The area joins the neighbors that have that color.",
    "Make the whole board one color within the taps you have.",
  ],
};
