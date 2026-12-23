import { describe, expect, it, vi } from "vitest";
import { emptySave, recordPlay, type SaveData } from "@game-center/puzzle-core/game";
import { createSaveStore, type SaveStorage } from "./store";

function setup(initial: SaveData | null, over: Partial<SaveStorage> = {}) {
  let push: (data: SaveData) => void = () => {};
  const saved: SaveData[] = [];
  const store = createSaveStore({
    load: async () => initial,
    save: async (data) => void saved.push(data),
    watch: (onChange) => void (push = onChange),
    ...over,
  });
  store.subscribe(() => {});
  return { store, saved, push: (data: SaveData) => push(data) };
}
const loaded = (store: ReturnType<typeof setup>["store"]) => vi.waitFor(() => expect(store.get()).not.toBeNull());

describe("save store", () => {
  it("ignores changes until the save is loaded, so nothing is overwritten", async () => {
    const { store, saved } = setup(recordPlay(emptySave(), "a"));
    expect(store.update((save) => recordPlay(save, "b"))).toBe(false);
    await loaded(store);
    expect(saved).toEqual([]);
    expect(store.update((save) => recordPlay(save, "b"))).toBe(true);
    expect(Object.keys(saved[0].levels)).toEqual(["a", "b"]);
  });

  it("merges what another tab wrote", async () => {
    const { store, push } = setup(recordPlay(emptySave(), "a"));
    await loaded(store);
    push(recordPlay(emptySave(), "b"));
    expect(Object.keys(store.get()!.levels)).toEqual(["a", "b"]);
  });

  it("tells when a save fails and when saving works again", async () => {
    let full = true;
    const { store } = setup(emptySave(), {
      save: () => (full ? Promise.reject(new Error("full")) : Promise.resolve()),
    });
    await loaded(store);
    expect(store.hasFailed()).toBe(false);
    store.update((save) => recordPlay(save, "a"));
    await vi.waitFor(() => expect(store.hasFailed()).toBe(true));
    full = false;
    store.update((save) => recordPlay(save, "a"));
    await vi.waitFor(() => expect(store.hasFailed()).toBe(false));
  });

  it("still works when storage is blocked", async () => {
    const { store } = setup(null, { load: () => Promise.reject(new Error("blocked")) });
    await loaded(store);
    expect(store.get()).toEqual(emptySave());
    expect(store.hasFailed()).toBe(true);
  });
});
