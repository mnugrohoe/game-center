import { describe, expect, it } from "vitest";

import {
  TRAIL_TIERS,
  generateTrailParams,
  trailParamsGenerator,
} from "./difficulty";

describe("trailParamsGenerator", () => {
  it("is deterministic for identical tier and seed", () => {
    const a = trailParamsGenerator.byTier(4, 12345);
    const b = trailParamsGenerator.byTier(4, 12345);

    expect(a).toEqual(b);
  });

  it("always respects board size bounds defined by tier", () => {
    TRAIL_TIERS.forEach((tier, idx) => {
      [1, 10, 99, 999, 12345].forEach((seed) => {
        const params = trailParamsGenerator.byTier(idx, seed);

        expect(params.rows).toBeGreaterThanOrEqual(tier.minSize);
        expect(params.rows).toBeLessThanOrEqual(tier.maxSize);

        expect(params.cols).toBeGreaterThanOrEqual(tier.minSize);
        expect(params.cols).toBeLessThanOrEqual(tier.maxSize);
      });
    });
  });

  it("always respects wall count bounds defined by tier", () => {
    TRAIL_TIERS.forEach((tier, idx) => {
      [1, 10, 99, 999, 12345].forEach((seed) => {
        const params = trailParamsGenerator.byTier(idx, seed);

        expect(params.wallCount).toBeGreaterThanOrEqual(tier.minWalls);
        expect(params.wallCount).toBeLessThanOrEqual(tier.maxWalls);
      });
    });
  });

  it("always generates clue counts within expected ratio range", () => {
    const MIN_CLUE_RATIO = 0.22;
    const MAX_CLUE_RATIO = 0.3;

    for (let score = 1; score <= 9; score++) {
      for (let seed = 0; seed < 50; seed++) {
        const params = generateTrailParams(score, seed);

        const area = params.rows * params.cols;

        const minExpected = Math.round(area * MIN_CLUE_RATIO);
        const maxExpected = Math.round(area * MAX_CLUE_RATIO);

        expect(params.clueCount).toBeGreaterThanOrEqual(
          Math.max(2, minExpected),
        );

        expect(params.clueCount).toBeLessThanOrEqual(Math.max(2, maxExpected));
      }
    }
  });

  it("always keeps clue count below board area", () => {
    for (let score = 1; score <= 9; score++) {
      for (let seed = 0; seed < 50; seed++) {
        const params = generateTrailParams(score, seed);

        const area = params.rows * params.cols;

        expect(params.clueCount).toBeGreaterThanOrEqual(2);
        expect(params.clueCount).toBeLessThan(area);
      }
    }
  });

  it("uses correct clue distribution by difficulty range", () => {
    expect(generateTrailParams(1, 1).clueDistribution).toBe("uniform");

    expect(generateTrailParams(2, 1).clueDistribution).toBe("uniform");

    expect(generateTrailParams(3, 1).clueDistribution).toBe("uniform");

    expect(generateTrailParams(4, 1).clueDistribution).toBe("balanced");

    expect(generateTrailParams(5, 1).clueDistribution).toBe("balanced");

    expect(generateTrailParams(6, 1).clueDistribution).toBe("balanced");

    expect(generateTrailParams(7, 1).clueDistribution).toBe("random");

    expect(generateTrailParams(8, 1).clueDistribution).toBe("random");

    expect(generateTrailParams(9, 1).clueDistribution).toBe("random");
  });

  it("enables timer only for Expert tier and above", () => {
    for (let score = 1; score <= 4; score++) {
      const params = generateTrailParams(score, 123);

      expect(params.timer).toBeUndefined();
    }

    for (let score = 5; score <= 9; score++) {
      const params = generateTrailParams(score, 123);

      expect(params.timer).toBeDefined();
      expect(params.timer).toBeGreaterThanOrEqual(90);
      expect(params.timer).toBeLessThanOrEqual(300);
    }
  });

  it("increases wall density as difficulty rises", () => {
    const seeds = [10, 20, 30, 40, 50];

    let beginnerWalls = 0;
    let nightmareWalls = 0;

    seeds.forEach((seed) => {
      beginnerWalls += generateTrailParams(1, seed).wallCount;
      nightmareWalls += generateTrailParams(9, seed).wallCount;
    });

    expect(nightmareWalls).toBeGreaterThan(beginnerWalls);
  });

  it("increases board size as difficulty rises", () => {
    const seeds = [10, 20, 30, 40, 50];

    let beginnerArea = 0;
    let nightmareArea = 0;

    seeds.forEach((seed) => {
      const easy = generateTrailParams(1, seed);
      const hard = generateTrailParams(9, seed);

      beginnerArea += easy.rows * easy.cols;
      nightmareArea += hard.rows * hard.cols;
    });

    expect(nightmareArea).toBeGreaterThan(beginnerArea);
  });

  it("increases hint penalty as difficulty rises", () => {
    const seeds = [10, 20, 30, 40, 50];

    let beginnerPenalty = 0;
    let nightmarePenalty = 0;

    seeds.forEach((seed) => {
      beginnerPenalty += generateTrailParams(1, seed).hintPenalty;
      nightmarePenalty += generateTrailParams(9, seed).hintPenalty;
    });

    expect(nightmarePenalty).toBeGreaterThan(beginnerPenalty);
  });
});
