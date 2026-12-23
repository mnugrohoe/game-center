import { ClockPlus, Grid2x2Check, Lightbulb, SearchCheck, type LucideIcon } from "lucide-react";
import type { Tool } from "@game-center/puzzle-core/game";
import { text } from "./i18n";

export const TOOL_ICONS: readonly (readonly [Tool, LucideIcon])[] = [
  ["hint", Lightbulb],
  ["check", SearchCheck],
  ["time", ClockPlus],
  ["solve", Grid2x2Check],
];

/** On levels with a limited number of guesses, the time tool adds a guess instead. */
export const textOf = (tool: Tool, byGuess: boolean) => (tool === "time" && byGuess ? text.extraGuess : text.tools[tool]);

export function ToolCount({ tool, count, byGuess = false }: { tool: Tool; count: number; byGuess?: boolean }) {
  const Icon = TOOL_ICONS.find(([id]) => id === tool)![1];
  const label = text.toolLeft(textOf(tool, byGuess).name, count);
  return (
    <span className="flex items-center gap-1.5 tabular-nums" title={label}>
      <Icon className="size-4" aria-hidden />
      <span aria-label={label}>{count}</span>
    </span>
  );
}
