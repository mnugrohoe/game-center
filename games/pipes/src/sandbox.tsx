"use client";

import { Sandbox } from "@game-center/ui/sandbox";
import { effort, make, params, presets, report } from "./lib/sandbox";
import { pipes } from "./play";

export default function PipesSandbox() {
  return <Sandbox def={{ game: pipes, params, presets, make, effort, report }} />;
}
