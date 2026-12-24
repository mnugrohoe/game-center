import { Moon, Sun } from "lucide-react";
import { OrbitCellValue } from "../types";

interface ORBIT_COMP {
  state: OrbitCellValue;
  icon: React.ReactNode;
}
export const ORBIT_SUN: ORBIT_COMP = {
  state: 1,
  icon: <Sun size="1em" fill="currentColor" />,
};
export const ORBIT_MOON: ORBIT_COMP = {
  state: 2,
  icon: <Moon size="1em" fill="currentColor" />,
};
export const ORBIT_EMPTY: Partial<ORBIT_COMP> = { state: 0 };
