import { tierShades } from "@game-center/puzzle-core/difficulty";
/**
 * games/mambo/src/lib/difficulty.ts
 *
 * Mambo difficulty config — uses the shared wave system.
 * DIFF_TIERS defined ONCE here (not duplicated in mambo/const.ts — delete that file).
 */
import { clamp } from "@game-center/puzzle-core/difficulty";
import { mkRng } from "@game-center/puzzle-core";
import { createParamsProvider } from "@game-center/puzzle-core/generator";
import type { MamboDiffTier, MamboParams } from "../types";

// ── Mambo tier definition ─────────────────────────────────────────────────────

export const MAMBO_TIERS: MamboDiffTier[] = [
  {
    name: "Dusk",
    ...tierShades("#ffc54a"),
    icon: "Sunset",
    diffScore: 1,
    sub: "4×4 · intro",
    gridSize: 4,
    initRatio: 0.56,
    constraintRatio: 0.18,
  },
  {
    name: "Ember",
    ...tierShades("#ffc54a"),
    icon: "Flame",
    diffScore: 2,
    sub: "4×4 · warm up",
    gridSize: 4,
    initRatio: 0.44,
    constraintRatio: 0.15,
  },
  {
    name: "Fog",
    ...tierShades("#ffc54a"),
    icon: "CloudFog",
    diffScore: 3,
    sub: "6×6 · mild",
    gridSize: 6,
    initRatio: 0.48,
    constraintRatio: 0.17,
  },
  {
    name: "Tide",
    ...tierShades("#ffc54a"),
    icon: "Waves",
    diffScore: 4,
    sub: "6×6 · steady",
    gridSize: 6,
    initRatio: 0.38,
    constraintRatio: 0.15,
  },
  {
    name: "Storm",
    ...tierShades("#ffc54a"),
    icon: "CloudLightning",
    diffScore: 5,
    sub: "6×6 · tricky",
    gridSize: 6,
    initRatio: 0.27,
    constraintRatio: 0.13,
  },
  {
    name: "Abyss",
    ...tierShades("#ffc54a"),
    icon: "CircleDot",
    diffScore: 6,
    sub: "8×8 · hard",
    gridSize: 8,
    initRatio: 0.37,
    constraintRatio: 0.15,
  },
  {
    name: "Void",
    ...tierShades("#ffc54a"),
    icon: "Moon",
    diffScore: 7,
    sub: "8×8 · brutal",
    gridSize: 8,
    initRatio: 0.26,
    constraintRatio: 0.12,
  },
  {
    name: "Eclipse",
    ...tierShades("#ffc54a"),
    icon: "Eclipse",
    diffScore: 8,
    sub: "8×8 · extreme",
    gridSize: 8,
    initRatio: 0.19,
    constraintRatio: 0.1,
  },
  {
    name: "Zenith",
    ...tierShades("#ffc54a"),
    icon: "Star",
    diffScore: 9,
    sub: "10×10 · master",
    gridSize: 10,
    initRatio: 0.19,
    constraintRatio: 0.09,
  },
];

// ── Score → puzzle params ─────────────────────────────────────────────────────

export function generateMamboParams(score: number, seed: number): MamboParams {
  const rng = mkRng(seed);

  const idx = clamp(Math.round(score) - 1, 0, MAMBO_TIERS.length - 1);
  const tier = MAMBO_TIERS[idx];

  const gridSize = tier.gridSize % 2 === 0 ? tier.gridSize : tier.gridSize + 1;
  const totalCells = gridSize * gridSize;
  const totalEdges = 2 * gridSize * (gridSize - 1);
  const variance = (rng() - 0.5) * 0.06;
  const finalInitRatio = clamp(tier.initRatio + variance, 0.1, 0.7);
  const finalConstraintRatio = clamp(
    tier.constraintRatio + variance,
    0.05,
    0.3,
  );

  const targetInitCount = Math.max(2, Math.round(totalCells * finalInitRatio));
  const targetLinksCount = Math.max(
    1,
    Math.round(totalEdges * finalConstraintRatio),
  );

  return {
    gridSize,
    targetInitCount,
    targetLinksCount,
    tier,
    seed,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Convenience Helpers
// ─────────────────────────────────────────────────────────────────────────────
export const mamboParamsGenerator = createParamsProvider(
  MAMBO_TIERS,
  generateMamboParams,
);
