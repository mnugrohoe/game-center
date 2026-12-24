import { tierShades } from "@game-center/puzzle-core/difficulty";
/**
 * games/kings/src/lib/difficulty.ts
 *
 * Kings-specific difficulty config.
 * DIFF_TIERS defined ONCE here — not in core/const, not in lib/utils.
 * Extends the shared DiffTier interface with Kings-specific grid bounds.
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

// Re-export shared helpers so game code can import from one place.
export {
  levelToDiffScore,
  diffScoreToTierIdx,
  levelToTierIdx,
  normalizeScore,
  lerp,
  clamp,
};

// ── Kings tier definition ─────────────────────────────────────────────────────

export interface KingsDiffTier extends DiffTier {
  minGrid: number;
  maxGrid: number;
}

export const KINGS_TIERS: KingsDiffTier[] = [
  {
    name: "Initiate",
    ...tierShades("#f7a8c4"),
    icon: "Sparkle",
    diffScore: 1,
    minGrid: 4,
    maxGrid: 5,
  },
  {
    name: "Squire",
    ...tierShades("#f7a8c4"),
    icon: "Sword",
    diffScore: 2,
    minGrid: 5,
    maxGrid: 6,
  },
  {
    name: "Knight",
    ...tierShades("#f7a8c4"),
    icon: "Shield",
    diffScore: 3,
    minGrid: 6,
    maxGrid: 7,
  },
  {
    name: "Baron",
    ...tierShades("#f7a8c4"),
    icon: "Award",
    diffScore: 4,
    minGrid: 7,
    maxGrid: 8,
  },
  {
    name: "Lord",
    ...tierShades("#f7a8c4"),
    icon: "Medal",
    diffScore: 5,
    minGrid: 7,
    maxGrid: 9,
  },
  {
    name: "King",
    ...tierShades("#f7a8c4"),
    icon: "Crown",
    diffScore: 6,
    minGrid: 8,
    maxGrid: 10,
  },
  {
    name: "Warlord",
    ...tierShades("#f7a8c4"),
    icon: "Swords",
    diffScore: 7,
    minGrid: 9,
    maxGrid: 11,
  },
  {
    name: "Champion",
    ...tierShades("#f7a8c4"),
    icon: "Trophy",
    diffScore: 8,
    minGrid: 10,
    maxGrid: 12,
  },
  {
    name: "Emperor",
    ...tierShades("#f7a8c4"),
    icon: "Gem",
    diffScore: 9,
    minGrid: 11,
    maxGrid: 13,
  },
];

// ── Score → puzzle params ─────────────────────────────────────────────────────

export interface KingsParams {
  N: number; /* grid size                            */
  compactness: number; /* 0–1: 1=round blobs, 0=spiky          */
  sizeVariance: number; /* 0–1: 0=equal, 1=wildly unequal       */
  tier: KingsDiffTier;
  seed: number;
}

export function generateKingsParams(score: number, seed: number): KingsParams {
  const rng = mkRng(seed);
  const norm = normalizeScore(score);
  const idx = clamp(Math.round(score) - 1, 0, KINGS_TIERS.length - 1);
  const tier = KINGS_TIERS[idx];
  const baseN = lerp(5, 15, norm);
  const N = clamp(Math.round(baseN + (rng() - 0.5) * 1.2), 5, 15);
  const compactness = clamp(lerp(0.9, 0.1, norm), 0.1, 0.95);
  const sizeVariance = clamp(lerp(0.0, 1.0, norm), 0.0, 1.0);
  return { N, compactness, sizeVariance, tier, seed };
}

// ─────────────────────────────────────────────────────────────────────────────
// Convenience Helpers
// ─────────────────────────────────────────────────────────────────────────────
export const kingsParamsGenerator = createParamsProvider(
  KINGS_TIERS,
  generateKingsParams,
);
