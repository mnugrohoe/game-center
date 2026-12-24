"use client";

import { Sandbox } from "@game-center/ui/sandbox";
import { effort, make, params, presets, report } from "./lib/sandbox";
import { trios } from "./play";

export default function TrioSandbox() {
  return <Sandbox def={{ game: trios, params, presets, make, effort, report }} />;
}
