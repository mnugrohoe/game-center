"use client";

import { Sandbox } from "@game-center/ui/sandbox";
import { effort, make, params, presets, report } from "./lib/sandbox";
import { splash } from "./play";

export default function SplashSandbox() {
  return <Sandbox def={{ game: splash, params, presets, make, effort, report }} />;
}
