import type { GameArt } from "@game-center/ui/types";
import cover from "./art/icon.webp";
import king from "./art/king.webp";
import region1 from "./art/region-1.webp";
import region2 from "./art/region-2.webp";
import region3 from "./art/region-3.webp";

export const art: GameArt = { flight: "rain", cover, pieces: [king, region1, region2, region3] };
