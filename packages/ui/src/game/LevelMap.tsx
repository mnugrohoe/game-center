"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, Crown, Gift, Lock, Star, Sun } from "lucide-react";
import { isOpen, isWon, resultOf, walletOf, type Level, type SaveData } from "@game-center/puzzle-core/game";
import { cn } from "../cn";
import { localize, text } from "./i18n";
import type { PlayableGame } from "./definition";
import { Balance } from "./Balance";
import { SaveWarning } from "./SaveWarning";
import { useSave } from "./store";
import { TOOL_ICONS, ToolCount } from "./tools";

const ROW = 92; // px between two levels
const TOP = 170; // room for the sunrise above the last level
const BOTTOM = 100;
const CHAPTER_GAP = 56; // extra room for the name of the next chapter
/** The color behind a chapter's name, one after the other. All light: the text on them is dark. */
const CHAPTER_TINTS = ["bg-sunlight", "bg-green-300", "bg-sky-300", "bg-pink-300", "bg-violet-300", "bg-orange-300"];

/** Percent from the left: a path that swings from side to side. */
const xOf = (n: number): number => 50 + 32 * Math.sin((n - 1) * 0.85);

/** Distance of a level from the bottom of the map. Chapters may have any length. */
const upOf = ({ n, chapter }: Level<unknown>): number => BOTTOM + (n - 1) * ROW + (chapter - 1) * CHAPTER_GAP;

/** A smooth line through every level, drawn from the bottom up. */
function pathOf(levels: readonly Level<unknown>[], height: number): string {
  const y = (n: number): number => height - upOf(levels[n - 1]);
  let d = `M ${xOf(1)} ${y(1)}`;
  for (let n = 2; n <= levels.length; n++) {
    d += ` C ${xOf(n - 1)} ${y(n - 1) - ROW / 2}, ${xOf(n)} ${y(n) + ROW / 2}, ${xOf(n)} ${y(n)}`;
  }
  return d;
}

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
  level, save, href, current, theme,
}: { level: Level<unknown>; save: SaveData; href: string; current: boolean; theme?: { shape: string; won: string } }) {
  const won = isWon(save, level.id);
  const open = won || current;
  const { stars } = resultOf(save, level.id);
  const special = level.kind !== "normal";
  const kind = level.kind === "boss" ? text.boss : level.kind === "bonus" ? text.bonus : null;
  const label = [text.level(level.n), kind, open ? (won ? text.stars(stars) : null) : text.locked].filter(Boolean).join(", ");

  const circle = (
    <span
      className={cn(
        "flex items-center justify-center border-2 font-title text-xl font-semibold",
        theme?.shape ?? "rounded-full",
        special ? "size-16" : "size-13",
        won && "shadow-press-dark",
        won && (theme ? cn("border-mist/40 text-night", theme.won) : "border-sunlight bg-dusk text-mist"),
        current && "border-mist bg-sunlight text-night shadow-press",
        !open && "border-haze/50 bg-night text-haze",
      )}
    >
      {level.kind === "boss" ? (
        <Crown className="size-7" aria-hidden />
      ) : level.kind === "bonus" ? (
        <Gift className="size-7" aria-hidden />
      ) : open ? (
        level.n
      ) : (
        <Lock className="size-4" aria-hidden />
      )}
    </span>
  );
  const body = (
    <>
      {circle}
      {(won || special || !open) && (
        <span className="rounded-full bg-night px-2 py-0.5 text-xs text-haze">
          {won ? <Stars count={stars} /> : level.n}
        </span>
      )}
    </>
  );
  const shared = "flex flex-col items-center gap-1 rounded-2xl p-1";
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
  const height = TOP + upOf(levels[levels.length - 1]);
  const current = save && levels.find((level) => isOpen(save, levels, level.n) && !isWon(save, level.id))?.n;
  const starCount = save ? levels.reduce((sum, level) => sum + resultOf(save, level.id).stars, 0) : 0;
  const wallet = save && walletOf(save);

  return (
    <div data-game={game.theme && game.id} className="play-screen min-h-dvh bg-theme-deep">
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
                <ToolCount tool={tool} count={wallet.tools[tool]} byGuess={game.triesLeft !== undefined} />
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
            levels.map(({ n }, i) => (
              <span
                key={n}
                aria-hidden
                className={cn(
                  "pointer-events-none absolute rounded-2xl shadow-block",
                  xOf(n) > 50 ? "left-5" : "right-5",
                  ["h-16 w-20", "h-20 w-16", "h-14 w-24"][n % 3],
                  game.theme!.plots[i % game.theme!.plots.length],
                  // Near the middle of the path there is no room beside it.
                  Math.abs(xOf(n) - 50) < 14 && "hidden",
                )}
                style={{ bottom: upOf(levels[i]) - 32 }}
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
              d={pathOf(levels, height)}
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
                    ? cn("left-1/2 -translate-x-1/2 rounded-xl px-4 py-1 whitespace-nowrap text-night shadow-press-dark", CHAPTER_TINTS[(first.chapter - 1) % CHAPTER_TINTS.length])
                    : "inset-x-0 text-mist",
                )}
                style={{ bottom: upOf(first) - 80 }}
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
                  style={{ left: `${xOf(level.n)}%`, bottom: upOf(level) }}
                >
                  <LevelNode level={level} save={save} href={`/games/${game.id}/${level.n}`} current={level.n === current} theme={game.theme} />
                </li>
              ))}
            </ol>
          )}
        </div>
      </main>
    </div>
  );
}
