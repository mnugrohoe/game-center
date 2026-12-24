"use client";

import { Sandbox } from "@game-center/ui/sandbox";
import { effort, make, params, presets, report } from "./lib/sandbox";
import { trail } from "./play";

export default function TrailSandbox() {
  return <Sandbox def={{ game: trail, params, presets, make, effort, report }} />;
}
