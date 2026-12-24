import { tierShades } from "@game-center/puzzle-core/difficulty";
import type { DiffTier } from "@game-center/puzzle-core/types";
import { lerp, clamp } from "@game-center/puzzle-core/difficulty";
import { mkRng } from "@game-center/puzzle-core";
import { createParamsProvider } from "@game-center/puzzle-core/generator";

export interface TrailDiffTier extends DiffTier {
  minSize: number;
  maxSize: number;

  minWalls: number;
  maxWalls: number;
}

export interface TrailParams {
  rows: number;
  cols: number;

  /**
   * Total numbered clues.
   * Includes clue #1 and clue #N.
   */
  clueCount: number;

  /**
   * Number of walls selected from
   * non-solution edges.
   */
  wallCount: number;

  /**
   * Strategy used when distributing
   * clues along the Hamiltonian path.
   */
  clueDistribution: "uniform" | "balanced" | "random";

  timer?: number;

  hintPenalty: number;

  tier: TrailDiffTier;
  seed: number;
}

export const TRAIL_TIERS: TrailDiffTier[] = [
  {
    name: "Stroll",
    ...tierShades("#ffa78a"),
    icon: "Footprints",
    diffScore: 1,
    minSize: 4,
    maxSize: 5,
    minWalls: 0,
    maxWalls: 2,

  },

  {
    name: "Path",
    ...tierShades("#ffa78a"),
    icon: "Route",
    diffScore: 2,
    minSize: 5,
    maxSize: 6,
    minWalls: 1,
    maxWalls: 4,

  },

  {
    name: "Walk",
    ...tierShades("#ffa78a"),
    icon: "Signpost",
    diffScore: 3,
    minSize: 6,
    maxSize: 7,
    minWalls: 3,
    maxWalls: 8,

  },

  {
    name: "Hike",
    ...tierShades("#ffa78a"),
    icon: "Tent",
    diffScore: 4,
    minSize: 7,
    maxSize: 8,
    minWalls: 6,
    maxWalls: 12,

  },

  {
    name: "Trek",
    ...tierShades("#ffa78a"),
    icon: "Compass",
    diffScore: 5,
    minSize: 8,
    maxSize: 9,
    minWalls: 10,
    maxWalls: 18,

  },

  {
    name: "Climb",
    ...tierShades("#ffa78a"),
    icon: "Mountain",
    diffScore: 6,
    minSize: 9,
    maxSize: 10,
    minWalls: 15,
    maxWalls: 24,

  },

  {
    name: "Ridge",
    ...tierShades("#ffa78a"),
    icon: "MountainSnow",
    diffScore: 7,
    minSize: 10,
    maxSize: 11,
    minWalls: 20,
    maxWalls: 30,

  },

  {
    name: "Summit",
    ...tierShades("#ffa78a"),
    icon: "Flag",
    diffScore: 8,
    minSize: 11,
    maxSize: 12,
    minWalls: 25,
    maxWalls: 40,

  },

  {
    name: "Expedition",
    ...tierShades("#ffa78a"),
    icon: "Telescope",
    diffScore: 9,
    minSize: 12,
    maxSize: 14,
    minWalls: 30,
    maxWalls: 60,

  },
];

export function generateTrailParams(
  diffScore: number,
  seed: number,
): TrailParams {
  const rng = mkRng(seed);
  const MIN_CLUE_RATIO = 0.22;
  const MAX_CLUE_RATIO = 0.3;
  const idx = clamp(Math.round(diffScore) - 1, 0, TRAIL_TIERS.length - 1);

  const tier = TRAIL_TIERS[idx];

  const rows =
    tier.minSize + Math.floor(rng() * (tier.maxSize - tier.minSize + 1));

  const cols =
    tier.minSize + Math.floor(rng() * (tier.maxSize - tier.minSize + 1));

  const area = rows * cols;

  const progress = idx / (TRAIL_TIERS.length - 1);

  // ─────────────────────────────────────
  // Clues
  // ─────────────────────────────────────

  const clueRatio = MIN_CLUE_RATIO + rng() * (MAX_CLUE_RATIO - MIN_CLUE_RATIO);

  const clueCount = clamp(
    Math.round(area * clueRatio),
    2,
    Math.max(2, area - 1),
  );

  // ─────────────────────────────────────
  // Walls
  // ─────────────────────────────────────

  const maxPossibleEdges = rows * (cols - 1) + cols * (rows - 1);

  const wallCount = clamp(
    tier.minWalls + Math.floor(rng() * (tier.maxWalls - tier.minWalls + 1)),
    0,
    Math.floor(maxPossibleEdges * 0.35),
  );

  // ─────────────────────────────────────
  // Distribution
  // ─────────────────────────────────────

  const clueDistribution: "uniform" | "balanced" | "random" =
    progress < 0.3 ? "uniform" : progress < 0.7 ? "balanced" : "random";

  // ─────────────────────────────────────
  // Optional timer
  // ─────────────────────────────────────

  let timer: number | undefined;

  if (idx >= 4) {
    timer = Math.round(lerp(300, 90, (idx - 4) / (TRAIL_TIERS.length - 5)));
  }

  const hintPenalty = Math.round(lerp(5, 50, progress));

  return {
    rows,
    cols,

    clueCount,
    wallCount,

    clueDistribution,

    timer,
    hintPenalty,

    tier,
    seed,
  };
}

export const trailParamsGenerator = createParamsProvider(
  TRAIL_TIERS,
  generateTrailParams,
);
