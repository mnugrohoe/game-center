"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Dices, Play as PlayIcon } from "lucide-react";
import { mkRng } from "@game-center/puzzle-core";
import { gradeOf, GRADES, inTier } from "@game-center/puzzle-core/game/grade";
import type { RngFn } from "@game-center/puzzle-core/types";
import type { Level, LevelRules } from "@game-center/puzzle-core/game";
import { cn } from "../cn";
import TierIcon from "../components/ui/TierIcon";
import type { PlayableGame } from "./definition";
import { gradeNames } from "./grades";
import { Play } from "./PlayScreen";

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

export interface SandboxMade<P> {
  puzzle: P;
  rules: LevelRules;
}

/** What one game adds to the shared sandbox. */
export interface SandboxDef<P, B, M> {
  game: PlayableGame<P, B, M>;
  params: SandboxParam[];
  /** A preset only fills the params; every one of them can be changed afterwards. */
  presets: { name: string; icon: string; values: SandboxValues }[];
  /** The generator that also builds the levels. Null when this try found nothing. */
  make: (values: SandboxValues, rng: RngFn) => SandboxMade<P> | null;
  /** The effort the bot gives a puzzle, as a level stores it; null when it cannot rate it. It decides the tier. */
  effort: (puzzle: P, rules: LevelRules) => number | null;
  /** What the bot says about a puzzle, as label and value. */
  report: (puzzle: P, rules: LevelRules) => [label: string, value: string | number][];
}

/** The tier is a param of every game: it keeps a seed only when the level of its puzzle would be of that grade. */
const TIER: SandboxParam = { key: "tier", label: "Tier", value: 0, min: 0, max: GRADES.length, show: (n) => (n ? gradeNames[GRADES[n - 1]] : "Any") };

/** Seeds tried after the given one before giving up. */
const TRIES = 200;

interface Built<P> extends SandboxMade<P> {
  /** What made it, so that the same numbers give the same puzzle again. */
  from: string;
  report: [string, string | number][];
}

const newSeed = (): number => Math.floor(Math.random() * 1_000_000);

export function Sandbox<P, B, M>({ def }: { def: SandboxDef<P, B, M> }) {
  const { game } = def;
  const params = [TIER, ...def.params];
  const [values, setValues] = useState<SandboxValues>(() => Object.fromEntries(params.map((p) => [p.key, p.value])));
  const [seed, setSeed] = useState(1);
  const [built, setBuilt] = useState<Built<P> | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);
  const reportOf = (puzzle: P, rules: LevelRules, effort = def.effort(puzzle, rules)): [string, string | number][] => {
    const tier: [string, string][] = effort === null ? [] : [["Tier", gradeNames[gradeOf(effort, game.grades)]]];
    return [...tier, ...def.report(puzzle, rules)];
  };
  /** The seed being tried, counted from 1; null when nothing runs. */
  const [trying, setTrying] = useState<number | null>(null);
  /** Counts the searches, so that a stopped one knows it is no longer wanted. */
  const search = useRef(0);
  useEffect(() => () => void search.current++, []);
  const busy = trying !== null;
  const stop = () => {
    search.current++;
    setTrying(null);
  };

  const set = (next: SandboxValues) => {
    setValues((old) => ({ ...old, ...next }));
    setFailed(false);
  };
  // A rare combination can take many seconds, so the screen gets a turn now and then: it shows the count and Stop.
  const generate = async (first: number) => {
    const mine = ++search.current;
    setSeed(first);
    setBuilt(null);
    setFailed(false);
    let shown = 0;
    for (let at = first; at < first + TRIES; at++) {
      if (performance.now() - shown > 100) {
        setTrying(at - first + 1);
        await new Promise((resume) => setTimeout(resume));
        if (search.current !== mine) return;
        shown = performance.now();
      }
      const made = def.make(values, mkRng(at));
      if (!made || (values.tier && !inTier(def.effort(made.puzzle, made.rules), game.grades, values.tier))) continue;
      setBuilt({ ...made, from: `Seed ${at}`, report: reportOf(made.puzzle, made.rules) });
      setSeed(at);
      return setTrying(null);
    }
    setTrying(null);
    setFailed(true);
  };
  const load = (n: number) => {
    const level = game.levels[n - 1];
    if (!level) return;
    setBuilt({ puzzle: level.puzzle, rules: level.rules, from: `Level ${n}`, report: reportOf(level.puzzle, level.rules, level.effort) });
    setFailed(false);
  };

  // A new try gets a new id, so that the screen starts over.
  const level = useMemo(
    (): Level<P> | null =>
      built && playing !== null
        ? {
            id: `sandbox-${playing}`,
            n: 1,
            chapter: 1,
            kind: "normal",
            rules: { ...built.rules, unlimited: true },
            par: 0,
            effort: 0,
            puzzle: built.puzzle,
          }
        : null,
    [built, playing],
  );
  if (level && built) {
    return <Play key={level.id} game={game} level={level} free={{ title: built.from, onBack: () => setPlaying(null) }} />;
  }

  return (
    <main className="play-screen min-h-dvh bg-night p-4">
      <div className="mx-auto flex max-w-md flex-col gap-5">
        <header className="flex items-center gap-1">
          <Link href="/sandbox" aria-label="Sandbox" className="play-icon-button">
            <ChevronLeft className="size-6" aria-hidden />
          </Link>
          <h1 className="flex-1 font-title text-xl font-semibold">{game.name} sandbox</h1>
          {game.levels.length > 0 && (
            <Link href={`/games/${game.id}`} className="play-button-quiet px-3">
              Back to game
            </Link>
          )}
        </header>

        <section aria-label="Presets" inert={busy} className="flex flex-wrap gap-2">
          {def.presets.map((preset) => {
            const active = Object.entries(preset.values).every(([key, value]) => values[key] === value);
            return (
              <button
                key={preset.name}
                type="button"
                aria-pressed={active}
                onClick={() => set(preset.values)}
                className={cn(
                  "play-focus flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold",
                  active ? "bg-sunlight text-night" : "bg-dusk hover:brightness-110",
                )}
              >
                <TierIcon name={preset.icon} />
                {preset.name}
              </button>
            );
          })}
        </section>

        <section aria-label="Params" inert={busy} className="flex flex-col gap-3">
          {params.filter((param) => param.when?.(values) ?? true).map(({ key, label, min, max, step = 1, toggle, list, show }) =>
            list ? (
              <label key={key} className="flex items-center justify-between gap-3 font-semibold">
                {label}
                <select value={values[key]} onChange={(event) => set({ [key]: Number(event.target.value) })} className="play-focus min-h-11 rounded-xl bg-dusk px-3">
                  {Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step).map((value) => (
                    <option key={value} value={value}>
                      {show?.(value) ?? value}
                    </option>
                  ))}
                </select>
              </label>
            ) : toggle ? (
              <label key={key} className="flex min-h-11 items-center justify-between gap-3 font-semibold">
                {label}
                <input
                  type="checkbox"
                  checked={values[key] === 1}
                  onChange={(event) => set({ [key]: event.target.checked ? 1 : 0 })}
                  className="play-focus size-6 accent-sunlight"
                />
              </label>
            ) : (
              <label key={key} className="flex flex-col gap-1">
                <span className="flex justify-between font-semibold">
                  {label}
                  <span className="tabular-nums">{show?.(values[key]) ?? values[key]}</span>
                </span>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={values[key]}
                  onChange={(event) => set({ [key]: Number(event.target.value) })}
                  className="play-focus h-8 w-full accent-sunlight"
                />
              </label>
            ),
          )}
        </section>

        <div className="flex items-end gap-2">
          <label className="flex flex-1 flex-col gap-1 font-semibold">
            Seed
            <input
              type="number"
              disabled={busy}
              value={seed}
              onChange={(event) => setSeed(Math.max(0, Math.floor(Number(event.target.value) || 0)))}
              className="play-focus min-h-11 w-full rounded-xl bg-dusk px-3 tabular-nums"
            />
          </label>
          <button type="button" aria-label="New seed" title="New seed" disabled={busy} className="play-icon-button" onClick={() => generate(newSeed())}>
            <Dices className="size-6" aria-hidden />
          </button>
          <button type="button" className="play-button" onClick={() => (busy ? stop() : generate(seed))}>
            {busy ? "Stop" : "Generate"}
          </button>
        </div>

        {game.levels.length > 0 && (
          <label className="flex items-center justify-between gap-3 font-semibold">
            Or load a level
            <select
              value=""
              disabled={busy}
              onChange={(event) => load(Number(event.target.value))}
              className="play-focus min-h-11 rounded-xl bg-dusk px-3"
            >
              <option value="" disabled>
                Choose
              </option>
              {game.levels.map(({ n }) => (
                <option key={n} value={n}>
                  Level {n}
                </option>
              ))}
            </select>
          </label>
        )}

        <section aria-live="polite" className="pb-6">
          {busy && <p className="tabular-nums text-haze">Trying seed {trying} of {TRIES}.</p>}
          {failed && <p className="text-dawn">Nothing found in {TRIES} seeds. Try another tier, board, or seed.</p>}
          {built && (
            <div className="flex flex-col gap-3">
              <h2 className="font-title text-lg font-semibold">{built.from}</h2>
              <dl className="rounded-2xl bg-dusk px-4 py-2">
                {built.report.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3 py-1">
                    <dt className="text-haze">{label}</dt>
                    <dd className="font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <button
                type="button"
                className="play-button flex items-center justify-center gap-2"
                onClick={() => setPlaying(Date.now())}
              >
                <PlayIcon className="size-5" aria-hidden />
                Play
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
