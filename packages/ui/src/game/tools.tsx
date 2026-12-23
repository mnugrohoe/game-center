import { ClockPlus, Lightbulb, SearchCheck, WandSparkles, type LucideIcon } from "lucide-react";
import type { Tool } from "@game-center/puzzle-core/game";
import { text } from "./i18n";

export const TOOL_ICONS: readonly (readonly [Tool, LucideIcon])[] = [
  ["hint", Lightbulb],
  ["check", SearchCheck],
  ["time", ClockPlus],
  ["solve", WandSparkles],
];

export function ToolCount({ tool, count }: { tool: Tool; count: number }) {
  const Icon = TOOL_ICONS.find(([id]) => id === tool)![1];
  const label = text.toolLeft(text.tools[tool].name, count);
  return (
    <span className="flex items-center gap-1.5 tabular-nums" title={label}>
      <Icon className="size-4" aria-hidden />
      <span aria-label={label}>{count}</span>
    </span>
  );
}
