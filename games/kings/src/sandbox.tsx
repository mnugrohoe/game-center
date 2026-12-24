"use client";

import { Sandbox } from "@game-center/ui/sandbox";
import { effort, make, params, presets, report } from "./lib/sandbox";
import { kings } from "./play";

export default function KingsSandbox() {
  return <Sandbox def={{ game: kings, params, presets, make, effort, report }} />;
}
