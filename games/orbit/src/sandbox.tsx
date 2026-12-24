"use client";

import { Sandbox } from "@game-center/ui/sandbox";
import { effort, make, params, presets, report } from "./lib/sandbox";
import { orbit } from "./play";

export default function OrbitSandbox() {
  return <Sandbox def={{ game: orbit, params, presets, make, effort, report }} />;
}
