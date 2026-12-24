"use client";

import { Sandbox } from "@game-center/ui/sandbox";
import { effort, make, params, presets, report } from "./lib/sandbox";
import { shikaku } from "./play";

export default function ShikakuSandbox() {
  return <Sandbox def={{ game: shikaku, params, presets, make, effort, report }} />;
}
