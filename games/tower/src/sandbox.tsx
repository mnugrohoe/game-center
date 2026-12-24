"use client";

import { Sandbox } from "@game-center/ui/sandbox";
import { effort, make, params, presets, report } from "./lib/sandbox";
import { tower } from "./play";

export default function TowerSandbox() {
  return <Sandbox def={{ game: tower, params, presets, make, effort, report }} />;
}
