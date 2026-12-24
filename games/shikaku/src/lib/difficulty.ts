import { tierShades } from "@game-center/puzzle-core/difficulty";
/**
 * games/shikaku/src/lib/difficulty.ts
 *
 * Rectangle puzzle difficulty system.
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

interface ShikakuDiffTier extends DiffTier {
  minBoard: number;
  maxBoard: number;
}

export const SHIKAKU_TIERS: ShikakuDiffTier[] = [
  {
    name: "Tile",
    ...tierShades("#8fe0c2"),
    icon: "Square",
    diffScore: 1,
    minBoard: 5,
    maxBoard: 6,
  },

  {
    name: "Plot",
    ...tierShades("#8fe0c2"),
    icon: "SquareDashed",
    diffScore: 2,
    minBoard: 7,
    maxBoard: 10,
  },

  {
    name: "Yard",
    ...tierShades("#8fe0c2"),
    icon: "Fence",
    diffScore: 3,
    minBoard: 8,
    maxBoard: 12,
  },

  {
    name: "Garden",
    ...tierShades("#8fe0c2"),
    icon: "Flower2",
    diffScore: 4,
    minBoard: 9,
    maxBoard: 14,
  },

  {
    name: "Field",
    ...tierShades("#8fe0c2"),
    icon: "Wheat",
    diffScore: 5,
    minBoard: 10,
    maxBoard: 16,
  },

  {
    name: "Block",
    ...tierShades("#8fe0c2"),
    icon: "LayoutGrid",
    diffScore: 6,
    minBoard: 12,
    maxBoard: 18,
  },

  {
    name: "District",
    ...tierShades("#8fe0c2"),
    icon: "Map",
    diffScore: 7,
    minBoard: 14,
    maxBoard: 20,
  },

  {
    name: "City",
    ...tierShades("#8fe0c2"),
    icon: "Building2",
    diffScore: 8,
    minBoard: 16,
    maxBoard: 22,
  },

  {
    name: "Country",
    ...tierShades("#8fe0c2"),
    icon: "Globe",
    diffScore: 9,
    minBoard: 18,
    maxBoard: 23,
  },
];

export const SHIKAKU_MIN_AREA = 2;

// ─────────────────────────────────────────────────────────────────────────────
// Puzzle Parameters
// ─────────────────────────────────────────────────────────────────────────────

export interface ShikakuParams {
  width: number;
  height: number;
  rectCount: number;

  /**
   * Rectangle shape quality.
   *
   * 1.0 = square-ish
   * 0.0 = long skinny regions
   */
  compactness: number;

  /**
   * Region size variation.
   *
   * 0.0 = uniform sizes
   * 1.0 = chaotic sizes
   */
  sizeVariance: number;

  /**
   * Anchor trickiness.
   *
   * 0.0 = informative anchors
   * 1.0 = misleading anchors
   */
  anchorAmbiguity: number;

  tier: ShikakuDiffTier;
  seed: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Score → Params
// ─────────────────────────────────────────────────────────────────────────────

export function generateShikakuParams(
  diffScore: number,
  seed: number,
): ShikakuParams {
  const rng = mkRng(seed);
  const idx = clamp(Math.round(diffScore) - 1, 0, SHIKAKU_TIERS.length - 1);
  const tier = SHIKAKU_TIERS[idx];
  const maxIdx = SHIKAKU_TIERS.length - 1;
  const minArea = SHIKAKU_MIN_AREA;

  const getSize = () =>
    clamp(
      Math.round(
        tier.minBoard +
          ((tier.maxBoard - tier.minBoard) * idx) / maxIdx +
          (rng() - 0.5) * 1.5,
      ),
      tier.minBoard,
      tier.maxBoard,
    );

  const boardWidth = getSize();
  const boardHeight = clamp(
    getSize() + Math.round((rng() - 0.5) * 2),
    tier.minBoard,
    tier.maxBoard,
  );

  const boardArea = boardWidth * boardHeight;

  const compactness = clamp(0.92 - (0.72 * idx) / maxIdx, 0.1, 1.0);
  const sizeVariance = clamp(0.15 + (0.85 * idx) / maxIdx, 0, 1);
  const anchorAmbiguity = clamp(idx / maxIdx, 0, 1);

  const hardLimit = Math.floor(boardArea / minArea);

  const minRectCount = Math.max(4, Math.ceil(boardArea / 8));
  const maxRectCount = Math.min(hardLimit, Math.floor(boardArea / 4));

  const targetDensity = lerp(0.26, 0.12, idx / maxIdx);
  const idealRectCount = boardArea * targetDensity;
  const rectCount = clamp(
    Math.round(idealRectCount * (0.9 + (rng() - 0.5) * 0.2)),
    minRectCount,
    maxRectCount,
  );

  const density = rectCount / boardArea;

  const adjustedCompactness = clamp(
    compactness * (1.0 - density * 0.18),
    0.1,
    1.0,
  );

  return {
    width: boardWidth,
    height: boardHeight,
    rectCount,
    compactness: adjustedCompactness,
    sizeVariance,
    anchorAmbiguity,
    tier,
    seed,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Convenience Helpers
// ─────────────────────────────────────────────────────────────────────────────
export const shikakuParamsGenerator = createParamsProvider(
  SHIKAKU_TIERS,
  generateShikakuParams,
);
