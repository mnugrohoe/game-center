/** How hard a level is, as the map and the play screen show it. Comes from the bot's effort, never from the number. */
export const GRADES = ["easy", "normal", "hard", "super"] as const;
export type Grade = (typeof GRADES)[number];

/**
 * The efforts from which a level counts as normal, hard, and super hard. Fixed numbers per game: a released level keeps
 * its grade when levels are added.
 */
export type GradeCuts = readonly [normal: number, hard: number, superHard: number];

export const gradeOf = (effort: number, cuts: GradeCuts): Grade => GRADES[cuts.filter((cut) => effort >= cut).length];

/** Whether a puzzle is of the wanted tier: 0 takes any, 1 to 4 name a grade. A puzzle that cannot be rated has none. */
export const inTier = (effort: number | null, cuts: GradeCuts, tier: number): boolean =>
  tier === 0 || (effort !== null && gradeOf(effort, cuts) === GRADES[tier - 1]);
