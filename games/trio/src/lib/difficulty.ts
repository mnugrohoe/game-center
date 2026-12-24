import { tierShades } from "@game-center/puzzle-core/difficulty";
// games/trio/src/lib/difficulty.ts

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
export interface TrioDiffTier extends DiffTier {
  minCards: number;
  maxCards: number;
}

export const SET_TIERS: TrioDiffTier[] = [
  {
    name: "Deal",
    ...tierShades("#c9a7ff"),
    icon: "Square",
    diffScore: 1,
    minCards: 12,
    maxCards: 12,
  },
  {
    name: "Shuffle",
    ...tierShades("#c9a7ff"),
    icon: "Shuffle",
    diffScore: 2,
    minCards: 12,
    maxCards: 15,
  },
  {
    name: "Draw",
    ...tierShades("#c9a7ff"),
    icon: "Copy",
    diffScore: 3,
    minCards: 15,
    maxCards: 15,
  },
  {
    name: "Hand",
    ...tierShades("#c9a7ff"),
    icon: "Hand",
    diffScore: 4,
    minCards: 15,
    maxCards: 16,
  },
  {
    name: "Suit",
    ...tierShades("#c9a7ff"),
    icon: "Spade",
    diffScore: 5,
    minCards: 16,
    maxCards: 18,
  },
  {
    name: "Run",
    ...tierShades("#c9a7ff"),
    icon: "ArrowRight",
    diffScore: 6,
    minCards: 18,
    maxCards: 20,
  },
  {
    name: "Flush",
    ...tierShades("#c9a7ff"),
    icon: "Droplets",
    diffScore: 7,
    minCards: 18,
    maxCards: 24,
  },
  {
    name: "Deck",
    ...tierShades("#c9a7ff"),
    icon: "Layers",
    diffScore: 8,
    minCards: 24,
    maxCards: 27,
  },
  {
    name: "Full house",
    ...tierShades("#c9a7ff"),
    icon: "House",
    diffScore: 9,
    minCards: 27,
    maxCards: 30,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// SET Procedural Parameters
// ─────────────────────────────────────────────────────────────────────────────
export interface TrioParams {
  totalCards: number;
  targetTrios: number;
  overlapFactor: number;
  maxExtraTrios: number;
  nearMissTarget: number;
  entropy: number;
  visualNoise: number;
  timer?: number; // Game session time limit in seconds
  hintPenalty: number;
  tier: TrioDiffTier;
  seed: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Score → Params Formula Engine
// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// Score → Params Formula Engine
// ─────────────────────────────────────────────────────────────────────────────
export function generateTrioParams(diffScore: number, seed: number): TrioParams {
  const rng = mkRng(seed);
  const idx = clamp(Math.round(diffScore) - 1, 0, SET_TIERS.length - 1);
  const tier = SET_TIERS[idx];
  const maxIdx = SET_TIERS.length - 1;
  const progress = idx / maxIdx;

  // Nilai RNG konstan untuk pergeseran positif/negatif (-0.5 sampai 0.5)
  const variance = () => rng() - 0.5;

  // 1. Procedurally determine total targeted card pool using the seed
  const exactMin = tier.minCards;
  const exactMax = tier.maxCards;
  // Menentukan acak murni di dalam rentang min dan max bawaan tier
  const totalCards = clamp(
    Math.round(lerp(exactMin, exactMax, rng())),
    exactMin,
    exactMax,
  );

  // 2. Gameplay difficulty vectors dengan variasi RNG kontekstual
  // targetTrios: berikan variasi ±1 set dari baseline progress
  const baseTargetTrios = lerp(2, 8, progress);
  const targetTrios = clamp(Math.round(baseTargetTrios + variance() * 1.5), 2, 9);

  // overlapFactor: berikan variasi acak halus sekitar ±0.3
  const baseOverlap = lerp(0.1, 4.0, progress);
  const overlapFactor = parseFloat(
    clamp(baseOverlap + variance() * 0.6, 0.1, 4.5).toFixed(2),
  );

  // maxExtraTrios: berikan variasi ±1 dari baseline progress
  const baseExtraTrios = lerp(1, 5, progress);
  const maxExtraTrios = clamp(Math.round(baseExtraTrios + variance() * 2), 0, 6);

  // nearMissTarget: berikan variasi acak cukup lebar ±3 karena rentangnya besar (0-25)
  const baseNearMiss = lerp(0, 20, progress);
  const nearMissTarget = clamp(
    Math.round(baseNearMiss + variance() * 6),
    0,
    25,
  );

  // 3. Perceptual Chaos Configuration (Variasi persentase atribut ±0.1)
  const baseEntropy = lerp(0.15, 1.0, progress);
  const entropy = parseFloat(
    clamp(baseEntropy + variance() * 0.2, 0.1, 1.0).toFixed(2),
  );

  const baseNoise = lerp(0.1, 1.0, progress);
  const visualNoise = parseFloat(
    clamp(baseNoise + variance() * 0.2, 0.05, 1.0).toFixed(2),
  );

  // 4. Hard Modifiers (Action-driven timers & penalty tracking)
  let timer: number | undefined = undefined;
  if (idx >= 4) {
    // Timer dasar dikurangi/ditambah variasi acak ±15 detik agar waktu bermain dinamis
    const baseTimer = lerp(150, 60, (idx - 4) / (maxIdx - 4));
    timer = clamp(Math.round(baseTimer + variance() * 30), 45, 180);
  }

  // hintPenalty: variasi ±4 poin penalti dari baseline
  const basePenalty = lerp(0, 30, progress);
  const hintPenalty = clamp(Math.round(basePenalty + variance() * 8), 0, 50);

  return {
    totalCards,
    targetTrios,
    overlapFactor,
    maxExtraTrios,
    nearMissTarget,
    entropy,
    visualNoise,
    timer,
    hintPenalty,
    tier,
    seed,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Convenience Hook / Provider Export
// ─────────────────────────────────────────────────────────────────────────────
export const setParamsGenerator = createParamsProvider(
  SET_TIERS,
  generateTrioParams,
);
