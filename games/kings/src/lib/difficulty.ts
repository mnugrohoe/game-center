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
    icon: "✦",
    diffScore: 1,
    minGrid: 4,
    maxGrid: 5,
    color: "#4a9e6a",
    dim: "#2a5e3a",
    bright: "#7ed4a0",
  },
  {
    name: "Squire",
    icon: "⚔",
    diffScore: 2,
    minGrid: 5,
    maxGrid: 6,
    color: "#5a9e7a",
    dim: "#3a6e4a",
    bright: "#8adaaa",
  },
  {
    name: "Knight",
    icon: "🛡",
    diffScore: 3,
    minGrid: 6,
    maxGrid: 7,
    color: "#4a7abe",
    dim: "#2a4a7e",
    bright: "#8ab4ee",
  },
  {
    name: "Baron",
    icon: "⚜",
    diffScore: 4,
    minGrid: 7,
    maxGrid: 8,
    color: "#7a9a2a",
    dim: "#4a6a10",
    bright: "#b4d45a",
  },
  {
    name: "Lord",
    icon: "👑",
    diffScore: 5,
    minGrid: 7,
    maxGrid: 9,
    color: "#a07a2a",
    dim: "#6a4a10",
    bright: "#d4aa5a",
  },
  {
    name: "King",
    icon: "♚",
    diffScore: 6,
    minGrid: 8,
    maxGrid: 10,
    color: "#9e4a9e",
    dim: "#5e2a6e",
    bright: "#cc80cc",
  },
  {
    name: "Warlord",
    icon: "⚡",
    diffScore: 7,
    minGrid: 9,
    maxGrid: 11,
    color: "#be4a4a",
    dim: "#7e1a1a",
    bright: "#ee8888",
  },
  {
    name: "Champion",
    icon: "🔱",
    diffScore: 8,
    minGrid: 10,
    maxGrid: 12,
    color: "#cc6622",
    dim: "#8a3008",
    bright: "#ff9966",
  },
  {
    name: "Demon",
    icon: "☠",
    diffScore: 9,
    minGrid: 11,
    maxGrid: 13,
    color: "#cc2222",
    dim: "#8a0808",
    bright: "#ff6666",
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
