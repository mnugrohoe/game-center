import type { Grade } from "@game-center/puzzle-core/game/grade";
import { localize } from "./i18n";

/** A grade has its own shape as well as its own color, so it never depends on color alone. */
export const GRADE_LOOK: Record<Grade, { shape: string; fill: string; edge: string }> = {
  easy: { shape: "rounded-full", fill: "bg-green-300", edge: "bg-green-300" },
  normal: { shape: "rounded-xl", fill: "bg-sky-300", edge: "bg-sky-300" },
  hard: { shape: "shape-hex", fill: "bg-orange-300", edge: "bg-orange-300" },
  super: { shape: "shape-burst", fill: "bg-fuchsia-300", edge: "bg-fuchsia-300" },
};

export const gradeNames: Record<Grade, string> = localize({
  en: { easy: "Easy", normal: "Normal", hard: "Hard", super: "Super hard" },
});
