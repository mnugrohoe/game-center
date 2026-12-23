/**
 * games/kings/src/lib/index.ts
 *
 * Barrel for all Kings algorithm modules.
 * Game components import from here — not from individual lib files.
 *
 * @example
 *   import { DIFF_TIERS, solveKings, measureRegions, formatTime } from ".";
 */
export * from "./constants";
export * from "./difficulty";
export * from "./generator";
export * from "./metrics";
export * from "./solver";
export * from "./validation";

// Convenience re-exports of shared utils most used by Kings
export { formatTime, formatScore } from "@game-center/puzzle-core/formatting";
export { getRegionBorders } from "@game-center/puzzle-core/grid";
export { mkRng, seedFromLevel, seedFromDiff } from "@game-center/puzzle-core/rng";
