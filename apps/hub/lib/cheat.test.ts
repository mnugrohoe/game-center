import { describe, expect, it } from "vitest";
import { CHEAT_KEYS, CHEAT_TAP_MS, CHEAT_TAPS, isCheat, pushKey, pushTap } from "./cheat";

describe("cheat code", () => {
  it("opens after the exact sequence, also after wrong keys and with caps lock", () => {
    const keys = ["x", "ArrowUp", ...CHEAT_KEYS.slice(0, -1), "A"].reduce(pushKey, [] as string[]);
    expect(isCheat(keys)).toBe(true);
    expect(isCheat(pushKey(keys, "a"))).toBe(false);
  });

  it("counts only quick taps", () => {
    const quick = Array.from({ length: CHEAT_TAPS }, (_, i) => i * 100).reduce(pushTap, [] as number[]);
    expect(quick).toHaveLength(CHEAT_TAPS);
    expect(pushTap(quick, CHEAT_TAP_MS * 2)).toHaveLength(1);
  });
});
