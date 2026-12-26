import { ClockPlus, Grid2x2Check, Lightbulb, SearchCheck, type LucideIcon } from "lucide-react";
import type { Tool } from "@game-center/puzzle-core/game";
import { text } from "./i18n";
import type { TryWord } from "./i18n";

export const TOOL_ICONS: readonly (readonly [Tool, LucideIcon])[] = [
  ["hint", Lightbulb],
  ["check", SearchCheck],
  ["time", ClockPlus],
  ["solve", Grid2x2Check],
];

/** On levels with a limited number of tries, the time tool adds a try instead: `byTry` names it. */
export const textOf = (tool: Tool, byTry: TryWord | null) => (tool === "time" && byTry ? text.extraTry(byTry) : text.tools[tool]);

export function ToolCount({ tool, count, byTry = null }: { tool: Tool; count: number; byTry?: TryWord | null }) {
  const Icon = TOOL_ICONS.find(([id]) => id === tool)![1];
  const label = text.toolLeft(textOf(tool, byTry).name, count);
  return (
    <span className="flex items-center gap-1.5 tabular-nums" title={label}>
      <Icon className="size-4" aria-hidden />
      <span aria-label={label}>{count}</span>
    </span>
  );
}
