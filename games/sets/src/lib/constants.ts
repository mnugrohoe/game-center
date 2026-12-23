// constants.ts
import { ColorToken, CountToken, SymbolToken, TextureToken } from "./types";

export const SYMBOLS: SymbolToken[] = ["diamond", "hourglass", "love"] as const;
export const COLORS: ColorToken[] = ["orange", "blue", "purple"] as const;
export const TEXTURES: TextureToken[] = [
  "outline",
  "striped",
  "solid",
] as const;
export const COUNTS: CountToken[] = [1, 2, 3] as const;
export const COLOR_MAP: Record<ColorToken, string> = {
  orange: "#dd5a00",
  blue: "#2a80d8",
  purple: "#46106a",
} as const;
