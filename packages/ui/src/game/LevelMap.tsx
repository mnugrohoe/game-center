"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, Crown, Gift, Lock, Star, Sun } from "lucide-react";
import { isOpen, isWon, resultOf, walletOf, type Level, type SaveData } from "@game-center/puzzle-core/game";
import { gradeOf, type Grade } from "@game-center/puzzle-core/game/grade";
import { cn } from "../cn";
import { GRADE_LOOK, gradeNames } from "./grades";
import { layoutOf, pathOf } from "./layout";
import { localize, text } from "./i18n";
import type { PlayableGame } from "./definition";
import { Balance } from "./Balance";
import { SaveWarning } from "./SaveWarning";
import { useSave } from "./store";
import { TOOL_ICONS, ToolCount } from "./tools";

/** Small stars in the night half of the map: always the same places, never moving. */
function skyOf(height: number): string {
  const count = Math.round(height / 45);
  return Array.from({ length: count }, (_, i) => {
    const x = (i * 75.49) % 100;
    const y = height - ((i * 0.5698) % 1) * height * 0.6;
    return `M ${x.toFixed(1)} ${y.toFixed(1)} h 0`;
  }).join(" ");
}

/** `animated`: the stars pop in one by one, after the sunrise. */
export function Stars({ count, className, animated = false }: { count: number; className?: string; animated?: boolean }) {
  return (
    <span className="flex justify-center gap-0.5" aria-hidden>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          className={cn("size-3.5", n <= count ? "fill-sunlight text-sunlight" : "fill-night/60 text-haze/50", animated && "animate-star", className)}
          style={animated ? { animationDelay: `${1500 + n * 200}ms` } : undefined}
        />
      ))}
    </span>
  );
}

function LevelNode({
  level, save, href, current, grade, beside,
}: { level: Level<unknown>; save: SaveData; href: string; current: boolean; grade: Grade; beside: boolean }) {
  const won = isWon(save, level.id);
  const open = won || current;
  const { stars } = resultOf(save, level.id);
  const special = level.kind !== "normal";
  const kind = level.kind === "boss" ? text.boss : level.kind === "bonus" ? text.bonus : null;
  const label = [text.level(level.n), kind, gradeNames[grade], open ? (won ? text.stars(stars) : null) : text.locked].filter(Boolean).join(", ");
  const { shape, fill, edge } = GRADE_LOOK[grade];
  const Icon = level.kind === "boss" ? Crown : level.kind === "bonus" ? Gift : null;

  // Two layers instead of a border, which a clipped shape would cut off.
  const node = (
    <span className={cn("relative flex items-center justify-center", special ? "size-16" : "size-13", open && "drop-shadow-md", !open && "opacity-75")}>
      {current && <span className={cn("absolute -inset-1.5 bg-sunlight", shape)} />}
      <span className={cn("absolute inset-0", shape, won ? "bg-mist/60" : current ? "bg-mist" : edge)} />
      <span className={cn("absolute inset-1", shape, open ? fill : "bg-night")} />
      <span className={cn("relative font-title text-xl font-semibold", open ? "text-night" : "text-haze")}>
        {Icon ? <Icon className="size-7" aria-hidden /> : open ? level.n : <Lock className="size-4" aria-hidden />}
      </span>
    </span>
  );
  const under = (won || special || !open) && (
    <span className="rounded-full bg-night px-2 py-0.5 text-xs text-haze">{won ? <Stars count={stars} /> : level.n}</span>
  );
  const body = (
    <>
      {node}
      {under && (beside ? <span className="absolute left-full ml-2 flex whitespace-nowrap">{under}</span> : under)}
    </>
  );
  const shared = "relative flex flex-col items-center gap-1 rounded-2xl p-1";
  return open ? (
    <Link href={href} aria-label={label} aria-current={current ? "step" : undefined} className={cn(shared, "play-focus transition-transform hover:scale-105 active:scale-95")}>
      {body}
    </Link>
  ) : (
    <span role="img" aria-label={label} className={shared}>
      {body}
    </span>
  );
}

export function LevelMap<P, B, M>({ game }: { game: PlayableGame<P, B, M> }) {
  const save = useSave();
  const here = useRef<HTMLLIElement>(null);
  const loaded = save !== null;
  useEffect(() => {
    if (loaded) here.current?.scrollIntoView({ block: "center" });
  }, [loaded]);

  const { levels } = game;
  const { chapters } = localize(game.texts);
  const layout = game.theme?.layout ?? "winding";
  const { points, path, frames, height } = layoutOf(layout, levels);
  const tower = layout === "tower";
  /** Plots lie beside a path that leaves them room. */
  const roomy = layout === "winding" || layout === "stairs" || layout === "arcs" || layout === "pipes";
  const current = save && levels.find((level) => isOpen(save, levels, level.n) && !isWon(save, level.id))?.n;
  // The place takes on the grade of the level the player is at.
  const grade = gradeOf(levels[(current ?? levels.length) - 1].effort, game.grades);
  const starCount = save ? levels.reduce((sum, level) => sum + resultOf(save, level.id).stars, 0) : 0;
  const wallet = save && walletOf(save);

  return (
    <div data-game={game.theme && game.id} data-grade={grade} className="play-screen min-h-dvh bg-theme-deep">
      <SaveWarning />
      <header className="sticky top-0 z-20 border-b border-haze/15 bg-night">
        <div className="mx-auto flex max-w-md items-center gap-2 px-2 py-2">
          <Link href="/" aria-label={text.games} className="play-icon-button">
            <ChevronLeft className="size-6" aria-hidden />
          </Link>
          <h1 className="flex-1 font-title text-2xl font-semibold">{game.name}</h1>
          {wallet && (
            <div className="flex items-center gap-3 pr-2 font-semibold tabular-nums">
              <span className="flex items-center gap-1" title={text.starsOf(starCount, levels.length * 3)}>
                <Star className="size-4 fill-sunlight text-sunlight" aria-hidden />
                <span aria-label={text.starsOf(starCount, levels.length * 3)}>{starCount}</span>
              </span>
              <Balance coins={wallet.coins} gems={wallet.gems} />
            </div>
          )}
        </div>
        {wallet && (
          <ul className="mx-auto flex max-w-md justify-around px-4 pb-2 text-sm text-haze">
            {TOOL_ICONS.map(([tool]) => (
              <li key={tool}>
                <ToolCount tool={tool} count={wallet.tools[tool]} byTry={game.triesLeft ? (game.tryWord ?? "guess") : null} />
              </li>
            ))}
          </ul>
        )}
      </header>

      <main
        className={cn(
          "mx-auto max-w-md bg-linear-to-t",
          game.theme ? "from-theme-deep to-theme-sky" : "from-night via-dusk via-70% to-dawn",
        )}
        aria-busy={!save}
      >
        <div className="relative" style={{ height }}>
          <p
            className={cn(
              "absolute inset-x-0 top-6 flex flex-col items-center gap-2 text-center text-sm font-medium",
              game.theme ? "text-mist" : "text-night",
            )}
          >
            <Sun className="size-14 fill-sunlight text-sunlight" aria-hidden />
            {text.moreSoon}
          </p>
          {/* Plots lie on the side the path is not. */}
          {game.theme &&
            roomy &&
            levels.map(({ n }, i) => (
              <span
                key={n}
                aria-hidden
                className={cn(
                  "pointer-events-none absolute rounded-2xl shadow-block",
                  points[i].x > 50 ? "left-5" : "right-5",
                  ["h-16 w-20", "h-20 w-16", "h-14 w-24"][n % 3],
                  game.theme!.plots[i % game.theme!.plots.length],
                  // Near the middle of the path there is no room beside it.
                  Math.abs(points[i].x - 50) < 14 && "hidden",
                )}
                style={{ bottom: points[i].up - 32 }}
              />
            ))}
          {/* The frame of each block of nine. */}
          {frames.map(([from, to]) => (
            <span
              key={from}
              aria-hidden
              className="pointer-events-none absolute inset-x-[10%] rounded-3xl border-3 border-mist/20 bg-mist/5"
              style={{ bottom: from - 52, height: to - from + 96 }}
            />
          ))}
          {/* A ring around every turn of eight levels. */}
          {layout === "arcs" &&
            points.map(({ up }, i) =>
              i % 8 === 4 ? (
                <span key={i} aria-hidden className="pointer-events-none absolute left-1/2 size-72 -translate-x-1/2 translate-y-1/2 rounded-full border-4 border-mist/15" style={{ bottom: up }} />
              ) : null,
            )}
          {tower && (
            <span aria-hidden className="shape-roof absolute left-1/2 h-16 w-60 -translate-x-1/2 bg-game-trio/50" style={{ bottom: points[points.length - 1].up + 46 }} />
          )}
          {/* A tower is built floor on floor: each level stands on a block of its own. */}
          {tower &&
            levels.map(({ n, kind }, i) => (
              <span
                key={n}
                aria-hidden
                className={cn(
                  // The game's colors, but a floor's own size.
                  game.theme!.plots[i % game.theme!.plots.length],
                  "pointer-events-none absolute left-1/2 h-22 -translate-x-1/2 translate-y-1/2 rounded-md shadow-block",
                  kind === "boss" ? "w-64" : n % 2 ? "w-44" : "w-48",
                )}
                style={{ bottom: points[i].up }}
              />
            ))}
          <svg className="absolute inset-0 size-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
            <path
              d={skyOf(height)}
              className="fill-none stroke-mist/60"
              strokeWidth={3}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={pathOf(points, height, path)}
              className="fill-none stroke-mist/35"
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray="1 14"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {levels
            .filter((level, i) => level.chapter !== levels[i - 1]?.chapter)
            .map((first) => (
              <h2
                key={first.chapter}
                className={cn(
                  "absolute text-center font-title text-lg font-medium",
                  game.theme
                    ? "left-1/2 -translate-x-1/2 rounded-xl bg-mist px-4 py-1 whitespace-nowrap text-night shadow-press-dark"
                    : "inset-x-0 text-mist",
                )}
                style={{ bottom: points[first.n - 1].up - 96 }}
              >
                {text.chapter(first.chapter, chapters[first.chapter - 1])}
              </h2>
            ))}
          {save && (
            <ol>
              {levels.map((level) => (
                <li
                  key={level.id}
                  ref={level.n === (current ?? levels.length) ? here : undefined}
                  className="absolute -translate-x-1/2 translate-y-1/2"
                  style={{ left: `${points[level.n - 1].x}%`, bottom: points[level.n - 1].up }}
                >
                  <LevelNode level={level} save={save} href={`/games/${game.id}/${level.n}`} current={level.n === current} grade={gradeOf(level.effort, game.grades)} beside={tower} />
                </li>
              ))}
            </ol>
          )}
        </div>
      </main>
    </div>
  );
}
