import { describe, expect, it } from "vitest";
import { isUsed, rangeOf, valueName, valuesFor, type SandboxParam } from "./sandbox-params";

const size: SandboxParam = { key: "size", label: "Board size", value: 6, min: 4, max: 8, step: 2 };
const bridges: SandboxParam = { key: "bridges", label: "Bridges", value: 0, min: 0, max: 6 };
const bends: SandboxParam = { key: "bends", label: "Bent bridges", value: 0, min: 0, max: 1, toggle: true, when: (values) => values.bridges > 0 };
const params = [size, bridges, bends];
const values = { size: 6, bridges: 0, bends: 0 };
const none = new Set<string>();

describe("sandbox params on Any", () => {
  it("keeps the values when nothing is on Any", () => {
    expect(valuesFor(params, values, none, 7)).toBe(values);
  });

  it("picks from the range and steps, the same for the same seed", () => {
    const seen = new Set<number>();
    for (let seed = 0; seed < 100; seed++) {
      const picked = valuesFor(params, values, new Set(["size"]), seed);
      expect(rangeOf(size)).toContain(picked.size);
      expect(picked).toEqual(valuesFor(params, values, new Set(["size"]), seed));
      expect(picked.bridges).toBe(0);
      seen.add(picked.size);
    }
    expect([...seen].sort()).toEqual([4, 6, 8]);
  });

  it("keeps the pick of one param when another leaves Any", () => {
    const both = valuesFor(params, values, new Set(["size", "bridges"]), 3);
    expect(valuesFor(params, { ...values, size: both.size }, new Set(["bridges"]), 3)).toEqual(both);
  });

  it("shows a param that a pick of Any may bring to use", () => {
    expect(isUsed(bends, params, values, none)).toBe(false);
    expect(isUsed(bends, params, values, new Set(["bridges"]))).toBe(true);
  });

  it("names switches and numbers", () => {
    expect(valueName(bends, 1)).toBe("On");
    expect(valueName(size, 4)).toBe("4");
  });
});
