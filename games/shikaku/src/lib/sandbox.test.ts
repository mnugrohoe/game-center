// @vitest-environment node
import { describe, expect, it } from "vitest";
import { mkRng } from "@game-center/puzzle-core";
import { make, params, presets, report } from "./sandbox";

const defaults: Record<string, number> = Object.fromEntries(params.map((p) => [p.key, p.value]));

describe("Shikaku sandbox", () => {
  it.each(presets)("makes and rates a puzzle for the preset $name", { timeout: 60_000 }, ({ values }) => {
    const full: Record<string, number> = { ...defaults, ...values };
    for (const { key, min, max } of params) expect(full[key] >= min && full[key] <= max, key).toBe(true);
    let made = null;
    for (let seed = 1; seed <= 200 && !made; seed++) made = make(full, mkRng(seed));
    expect(made).not.toBeNull();
    expect(report(made!.puzzle, made!.rules).length).toBeGreaterThan(1);
  });
});
