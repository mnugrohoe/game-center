import { describe, expect, it } from "vitest";
import { newGuest, readUser } from "./user";

describe("user", () => {
  it("makes a guest code once and keeps it", () => {
    const first = readUser(null, () => 0);
    expect(first).toEqual({ id: "guest22222", patterns: false });
    expect(readUser(JSON.stringify({ ...first, patterns: true }))).toEqual({ id: "guest22222", patterns: true });
    expect(newGuest()).toMatch(/^guest[a-z0-9]{5}$/);
  });

  it("starts over from anything unreadable", () => {
    for (const raw of ["{", "null", '{"id":"<b>"}']) expect(readUser(raw, () => 0).id).toBe("guest22222");
  });
});
