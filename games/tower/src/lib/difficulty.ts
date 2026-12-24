import { tierShades } from "@game-center/puzzle-core/difficulty";
/**
 * games/tower/src/lib/difficulty.ts
 *
 * Sequence puzzle difficulty system.
 *
 * Architecture:
 * level
 * → diff score
 * → procedural params
 * → generator
 */

import type { DiffTier } from "@game-center/puzzle-core/types";
import {
  levelToDiffScore,
  diffScoreToTierIdx,
  levelToTierIdx,
  normalizeScore,
  lerp,
  clamp,
} from "@game-center/puzzle-core/difficulty";
import { mkRng } from "@game-center/puzzle-core";
import { createParamsProvider } from "@game-center/puzzle-core/generator";

// ─────────────────────────────────────────────────────────────────────────────
// Re-export shared helpers
// ─────────────────────────────────────────────────────────────────────────────

export {
  levelToDiffScore,
  diffScoreToTierIdx,
  levelToTierIdx,
  normalizeScore,
  lerp,
  clamp,
};

// ─────────────────────────────────────────────────────────────────────────────
// Tier Definition
// ─────────────────────────────────────────────────────────────────────────────

export interface TowerDiffTier extends DiffTier {
  /** Total slot count for the sequence */
  size: number;
  /** Max unique colors available to pull from the pool for this tier */
  uniqueColors: number;
  /** Maximum duplicates allowed for any single color */
  maxSameColor: number;
  /** Additional shuffle/chaos factor */
  variance: number;
}

export const TOWER_DIFF_TIERS: TowerDiffTier[] = [
  {
    name: "Pebble",
    ...tierShades("#9ccbff"),
    icon: "Circle",
    diffScore: 1,
    size: 3,
    uniqueColors: 3,
    maxSameColor: 1,
    variance: 1,
  },
  {
    name: "Wood",
    ...tierShades("#9ccbff"),
    icon: "TreePine",
    diffScore: 2,
    size: 3,
    uniqueColors: 3,
    maxSameColor: 2,
    variance: 2,
  },
  {
    name: "Stone",
    ...tierShades("#9ccbff"),
    icon: "BrickWall",
    diffScore: 3,
    size: 3,
    uniqueColors: 4,
    maxSameColor: 2,
    variance: 3,
  },
  {
    name: "Iron",
    ...tierShades("#9ccbff"),
    icon: "Link",
    diffScore: 4,
    size: 4,
    uniqueColors: 4,
    maxSameColor: 3,
    variance: 4,
  },
  {
    name: "Crystal",
    ...tierShades("#9ccbff"),
    icon: "Gem",
    diffScore: 5,
    size: 4,
    uniqueColors: 5,
    maxSameColor: 3,
    variance: 5,
  },
  {
    name: "Arcane",
    ...tierShades("#9ccbff"),
    icon: "Sparkles",
    diffScore: 6,
    size: 4,
    uniqueColors: 5,
    maxSameColor: 4,
    variance: 6,
  },
  {
    name: "Void",
    ...tierShades("#9ccbff"),
    icon: "Orbit",
    diffScore: 7,
    size: 5,
    uniqueColors: 5,
    maxSameColor: 5,
    variance: 7,
  },
  {
    name: "Inferno",
    ...tierShades("#9ccbff"),
    icon: "Flame",
    diffScore: 8,
    size: 5,
    uniqueColors: 5,
    maxSameColor: 999,
    variance: 8,
  },
  {
    name: "Titan",
    ...tierShades("#9ccbff"),
    icon: "Castle",
    diffScore: 9,
    size: 5,
    uniqueColors: 5,
    maxSameColor: 999,
    variance: 9,
  },
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// Tower Parameters & Live Generation Runtime
// ─────────────────────────────────────────────────────────────────────────────

export interface TowerParams {
  /** The configuration size for this match instance */
  size: number;
  /** Number of distinct color ids available (0 to uniqueColors - 1) */
  uniqueColors: number;
  /** Allowed duplicates constraint rule */
  maxSameColor: number;
  /** Maximum vertical stack limit before collapsing */
  maxTowerHeight: number;
  /** Procedural distribution deviation weight */
  entropyFactor: number;
  tier: TowerDiffTier;
  seed: number;
}

/**
 * Score → Params
 * Translates a normalized continuous difficulty score into unique procedural gameplay parameters.
 */
export function generateTowerParams(
  diffScore: number,
  seed: number,
): TowerParams {
  const rng = mkRng(seed);
  const idx = clamp(Math.round(diffScore) - 1, 0, TOWER_DIFF_TIERS.length - 1);
  const tier = TOWER_DIFF_TIERS[idx];
  const maxIdx = TOWER_DIFF_TIERS.length - 1;

  // Derive contextual entropy factor based on procedural variance and current selection
  const entropyFactor = clamp(
    (tier.variance / 9) * (0.85 + (rng() - 0.5) * 0.3),
    0,
    1.0,
  );

  // Procedurally scale standard tower limit parameters
  // Lower tiers provide a wider margin of safety, high tiers tighten down downwards
  const baseHeight = lerp(12, 8, idx / maxIdx);
  const maxTowerHeight = clamp(
    Math.round(baseHeight + (rng() - 0.5) * 2),
    6,
    15,
  );

  return {
    size: tier.size,
    uniqueColors: tier.uniqueColors,
    maxSameColor: tier.maxSameColor,
    maxTowerHeight,
    entropyFactor,
    tier,
    seed,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Convenience Helpers
// ─────────────────────────────────────────────────────────────────────────────
export const towerParamsGenerator = createParamsProvider(
  TOWER_DIFF_TIERS,
  generateTowerParams,
);
