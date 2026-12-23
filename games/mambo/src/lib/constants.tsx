import { Moon, Sun } from "lucide-react";
import { MamboCellValue } from "../types";

interface MAMBO_COMP {
  state: MamboCellValue;
  icon: React.ReactNode;
}
export const MAMBO_SUN: MAMBO_COMP = {
  state: 1,
  icon: <Sun size="1em" fill="currentColor" />,
};
export const MAMBO_MOON: MAMBO_COMP = {
  state: 2,
  icon: <Moon size="1em" fill="currentColor" />,
};
export const MAMBO_EMPTY: Partial<MAMBO_COMP> = { state: 0 };
