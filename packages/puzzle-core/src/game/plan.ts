/** Lays out the plan of a chapter for the level builders (`games/<id>/src/lib/levels.build.test.ts`). */

/** 0 = the lightest puzzle that fits a wish, 1 = the heaviest. */
export type Planned<W> = W & { at: number; kind?: "bonus" | "boss" };

/**
 * One chapter: each stage is a wish and how many levels take it. Inside a stage the levels get harder in waves.
 * The bonus comes before the last stage, and the boss closes the chapter.
 */
export function planChapter<W extends object>(stages: [wish: W, levels: number][], bonus: W, boss: W): Planned<W>[] {
  const planned = stages.map(([wish, levels]) =>
    Array.from({ length: levels }, (_, i): Planned<W> => {
      const rise = 0.05 + (0.7 * i) / Math.max(1, levels - 1);
      return { ...wish, at: Math.round((rise + [0, 0.15, -0.05][i % 3]) * 100) / 100 };
    }),
  );
  return [...planned.slice(0, -1).flat(), { ...bonus, at: 0.4, kind: "bonus" }, ...planned[planned.length - 1], { ...boss, at: 0.8, kind: "boss" }];
}
