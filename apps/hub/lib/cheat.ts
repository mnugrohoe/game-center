/**
 * The secret door to /sandbox. It hides developer tools from players; it is not security,
 * because this code is public in the site's files.
 */
export const CHEAT_KEYS = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a",
];
export const CHEAT_TAPS = 7;
export const CHEAT_TAP_MS = 3000;

/** The last keys pressed, only as many as the code needs. */
export const pushKey = (keys: readonly string[], key: string): string[] =>
  [...keys, key.length === 1 ? key.toLowerCase() : key].slice(-CHEAT_KEYS.length);

export const isCheat = (keys: readonly string[]): boolean =>
  keys.length === CHEAT_KEYS.length && CHEAT_KEYS.every((key, i) => keys[i] === key);

/** Taps still inside the time window, with the new one. */
export const pushTap = (taps: readonly number[], now: number): number[] => [
  ...taps.filter((at) => now - at < CHEAT_TAP_MS),
  now,
];

const KEY = "game-center:sandbox";
export const openSandbox = (): void => {
  try {
    localStorage.setItem(KEY, "open");
  } catch {
    // Storage is blocked: the door stays closed.
  }
};
export const isSandboxOpen = (): boolean => {
  try {
    return localStorage.getItem(KEY) === "open";
  } catch {
    return false;
  }
};
