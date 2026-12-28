/** The params of a sandbox, and the value "Any": one picked from the param's range by the seed. */
import { mkRng } from "@game-center/puzzle-core";

export interface SandboxParam {
  key: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Shown as a switch; 0 is off and 1 is on. */
  toggle?: boolean;
  /** Shown as a list to pick from: for many values that are names, where a slider is hard to aim. */
  list?: boolean;
  /** What a value is called, shown in place of the number. */
  show?: (value: number) => string;
  /** False when the param does nothing with the other values; it is then not shown. */
  when?: (values: SandboxValues) => boolean;
}

export type SandboxValues = Record<string, number>;

/** The picks draw from a stream of their own, so that setting by hand what was picked gives the same puzzle. */
const PICK_STREAM = 0x5f3759df;

export function rangeOf({ min, max, step = 1 }: SandboxParam): number[] {
  return Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step);
}

/** The values for one seed: every param set to Any gets one of its own values, the same for the same seed. */
export function valuesFor(params: SandboxParam[], values: SandboxValues, any: ReadonlySet<string>, seed: number): SandboxValues {
  if (any.size === 0) return values;
  const rng = mkRng((seed ^ PICK_STREAM) >>> 0);
  const picked = { ...values };
  for (const param of params) {
    // Drawn for every param, so that one param leaving Any does not change the picks of the others.
    const draw = rng();
    const range = rangeOf(param);
    if (any.has(param.key)) picked[param.key] = range[Math.floor(draw * range.length)];
  }
  return picked;
}

/** Whether a param can do something: with these values, or with a value that a param on Any may get. */
export function isUsed(param: SandboxParam, params: SandboxParam[], values: SandboxValues, any: ReadonlySet<string>): boolean {
  const { when } = param;
  if (!when || when(values)) return true;
  return params.some((other) => other !== param && any.has(other.key) && rangeOf(other).some((value) => when({ ...values, [other.key]: value })));
}

/** A value as the sandbox names it. */
export function valueName({ toggle, show }: SandboxParam, value: number): string {
  if (toggle) return value === 1 ? "On" : "Off";
  return show?.(value) ?? String(value);
}
