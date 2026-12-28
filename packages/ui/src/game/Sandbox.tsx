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
import { isUsed, rangeOf, valueName, valuesFor, type SandboxParam, type SandboxValues } from "./sandbox-params";

export type { SandboxParam, SandboxValues };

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
  /** What the params on Any got. */
  picked: [label: string, value: string][];
}

const newSeed = (): number => Math.floor(Math.random() * 1_000_000);

export function Sandbox<P, B, M>({ def }: { def: SandboxDef<P, B, M> }) {
  const { game } = def;
  const params = [TIER, ...def.params];
  const [values, setValues] = useState<SandboxValues>(() => Object.fromEntries(params.map((p) => [p.key, p.value])));
  /** The params set to Any: each seed picks its own value for them. */
  const [any, setAny] = useState<ReadonlySet<string>>(() => new Set());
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
    setAny((old) => new Set([...old].filter((key) => !(key in next))));
    setFailed(false);
  };
  const toggleAny = (key: string) => {
    setAny((old) => new Set(old.has(key) ? [...old].filter((other) => other !== key) : [...old, key]));
    setFailed(false);
  };
  /**
   * The puzzle of the first seed from this one that fits the params; null when none of the tried ones does, or the
   * search was stopped. A rare combination can take many seconds, so the screen gets a turn now and then: it shows the
   * count and Stop.
   */
  const find = async (first: number): Promise<{ made: Built<P>; at: number } | null> => {
    const mine = ++search.current;
    setFailed(false);
    let shown = 0;
    for (let at = first; at < first + TRIES; at++) {
      if (performance.now() - shown > 100) {
        setTrying(at - first + 1);
        await new Promise((resume) => setTimeout(resume));
        if (search.current !== mine) return null;
        shown = performance.now();
      }
      const used = valuesFor(params, values, any, at);
      const made = def.make(used, mkRng(at));
      if (!made || (used.tier && !inTier(def.effort(made.puzzle, made.rules), game.grades, used.tier))) continue;
      setTrying(null);
      const picked = params
        .filter((param) => any.has(param.key) && (param.when?.(used) ?? true))
        .map((param): [string, string] => [param.label, valueName(param, used[param.key])]);
      return { made: { ...made, from: `Seed ${at}`, report: reportOf(made.puzzle, made.rules), picked }, at };
    }
    setTrying(null);
    setFailed(true);
    return null;
  };
  const generate = async (first: number) => {
    setSeed(first);
    setBuilt(null);
    const found = await find(first);
    if (!found) return;
    setBuilt(found.made);
    setSeed(found.at);
  };
  /** From the win screen: the same params with a new seed, played at once. */
  const playNext = async () => {
    const found = await find(newSeed());
    if (!found) return;
    setBuilt(found.made);
    setSeed(found.at);
    setPlaying(Date.now());
  };
  const load = (n: number) => {
    const level = game.levels[n - 1];
    if (!level) return;
    setBuilt({ puzzle: level.puzzle, rules: level.rules, from: `Level ${n}`, report: reportOf(level.puzzle, level.rules, level.effort), picked: [] });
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
    const note = busy ? `Trying seed ${trying} of ${TRIES}.` : failed ? `Nothing found in ${TRIES} seeds. Next tries others.` : "";
    const onBack = () => {
      stop();
      setFailed(false);
      setPlaying(null);
    };
    return <Play key={level.id} game={game} level={level} free={{ title: built.from, onBack, next: { run: playNext, stop, busy, note } }} />;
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
            const active = Object.entries(preset.values).every(([key, value]) => values[key] === value && !any.has(key));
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
          {params
            .filter((param) => isUsed(param, params, values, any))
            .map((param) => {
              const { key, label, min, max, step = 1, toggle, list } = param;
              const isAny = any.has(key);
              const dim = isAny && "opacity-40";
              return (
                <div key={key} className="flex items-center gap-2">
                  {list ? (
                    <label className="flex min-w-0 flex-1 items-center justify-between gap-3 font-semibold">
                      {label}
                      <select
                        value={isAny ? "any" : values[key]}
                        onChange={(event) => (event.target.value === "any" ? toggleAny(key) : set({ [key]: Number(event.target.value) }))}
                        className="play-focus min-h-11 min-w-0 rounded-xl bg-dusk px-3"
                      >
                        <option value="any">Any</option>
                        {rangeOf(param).map((value) => (
                          <option key={value} value={value}>
                            {valueName(param, value)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : toggle ? (
                    <label className="flex min-h-11 flex-1 items-center justify-between gap-3 font-semibold">
                      {label}
                      <input
                        type="checkbox"
                        ref={(box) => {
                          if (box) box.indeterminate = isAny;
                        }}
                        checked={values[key] === 1}
                        onChange={(event) => set({ [key]: event.target.checked ? 1 : 0 })}
                        className={cn("play-focus size-6 accent-sunlight", dim)}
                      />
                    </label>
                  ) : (
                    <label className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex justify-between font-semibold">
                        {label}
                        <span className="tabular-nums">{isAny ? "Any" : valueName(param, values[key])}</span>
                      </span>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={values[key]}
                        onChange={(event) => set({ [key]: Number(event.target.value) })}
                        className={cn("play-focus h-8 w-full accent-sunlight", dim)}
                      />
                    </label>
                  )}
                  {/* The tier has its own Any, as its first value. */}
                  {param !== TIER && (
                    <button
                      type="button"
                      aria-label={`Any ${label.toLowerCase()}`}
                      aria-pressed={isAny}
                      onClick={() => toggleAny(key)}
                      className={cn("play-focus min-h-11 min-w-11 rounded-xl px-3 text-sm font-semibold", isAny ? "bg-sunlight text-night" : "bg-dusk hover:brightness-110")}
                    >
                      Any
                    </button>
                  )}
                </div>
              );
            })}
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
              {built.picked.length > 0 && (
                <div className="rounded-2xl bg-dusk px-4 py-2">
                  <h3 className="py-1 text-sm font-semibold text-sunlight">Picked for Any</h3>
                  <dl>
                    {built.picked.map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-3 py-1">
                        <dt className="text-haze">{label}</dt>
                        <dd className="text-right font-semibold tabular-nums">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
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
