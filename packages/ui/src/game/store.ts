"use client";

/**
 * Where progress lives. Everything goes through SaveStorage, so an account can replace the
 * browser later: load, save, and merge what other devices did.
 */
import { useSyncExternalStore } from "react";
import { emptySave, mergeSaves, parseSave, type SaveData } from "@game-center/puzzle-core/game";

export interface SaveStorage {
  load(): Promise<SaveData | null>;
  save(data: SaveData): Promise<void>;
  /** Called with data written elsewhere: another tab now, another device later. */
  watch(onChange: (data: SaveData) => void): void;
}

const KEY = "game-center:save";

const browserStorage: SaveStorage = {
  async load() {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return null;
    const data = parseSave(raw);
    // Unreadable, or written by a newer version: keep a copy instead of overwriting it.
    if (!data) localStorage.setItem(`${KEY}:unreadable`, raw);
    return data;
  },
  async save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  },
  watch(onChange) {
    window.addEventListener("storage", (event) => {
      const data = event.key === KEY && event.newValue ? parseSave(event.newValue) : null;
      if (data) onChange(data);
    });
  },
};

export function createSaveStore(storage: SaveStorage) {
  let state: SaveData | null = null;
  let started = false;
  let failed = false;
  const listeners = new Set<() => void>();
  const tell = (): void => listeners.forEach((listener) => listener());
  const set = (next: SaveData): void => {
    state = next;
    tell();
  };
  const setFailed = (next: boolean): void => {
    if (failed === next) return;
    failed = next;
    tell();
  };
  const start = async (): Promise<void> => {
    if (started) return;
    started = true;
    // Storage can be blocked (private window): the game still works, without saving.
    const loaded = await storage.load().catch(() => {
      setFailed(true);
      return null;
    });
    set(loaded ?? emptySave());
    storage.watch((data) => set(state ? mergeSaves(state, data) : data));
  };
  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      void start();
      return () => void listeners.delete(listener);
    },
    /** Null until loaded. */
    get: (): SaveData | null => state,
    /** True while progress cannot be stored; the player has to know. */
    hasFailed: (): boolean => failed,
    /** `change` returns null to leave everything as it is. Tells whether it changed. */
    update(change: (save: SaveData) => SaveData | null): boolean {
      const next = state && change(state);
      if (!next) return false;
      set(next);
      storage.save(next).then(
        () => setFailed(false),
        () => setFailed(true),
      );
      return true;
    },
  };
}

export const saveStore = createSaveStore(browserStorage);

/** Null on the server and until the save is loaded. */
export const useSave = (): SaveData | null => useSyncExternalStore(saveStore.subscribe, saveStore.get, () => null);
export const useSaveFailed = (): boolean => useSyncExternalStore(saveStore.subscribe, saveStore.hasFailed, () => false);
