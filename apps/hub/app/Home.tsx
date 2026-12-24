"use client";

import Link from "next/link";
import * as m from "motion/react-m";
import { Star } from "lucide-react";
import { isOpen, isWon, resultOf, walletOf, type SaveData } from "@game-center/puzzle-core/game";
import { Ornament } from "@game-center/ui/components/ui/Ornament";
import { localize, SaveWarning, text as shared, useSave } from "@game-center/ui/game";
import coin from "@game-center/ui/art/coin.webp";
import { games, type HubGame } from "@/lib/games";
import { SecretTitle } from "./SecretTitle";

const text = localize({
  en: {
    title: "Game Center",
    tagline: "Logic puzzles at your own pace.",
    play: "Play",
    resume: "Continue",
    more: "More games",
    soon: "Coming soon",
    progress: (n: number, all: number) => `Level ${n} of ${all}`,
    short: (n: number, all: number) => `Level ${n} / ${all}`,
    done: "All levels won",
  },
});

/** The game with levels that was played last; the first one for a new player. */
function lastPlayed(save: SaveData | null): HubGame {
  const withLevels = games.filter((game) => game.levels);
  const at = (game: HubGame): number => save?.sessions[game.meta.id]?.at ?? 0;
  return withLevels.reduce((a, b) => (at(b) > at(a) ? b : a));
}

/** Where a player stands in one game, from the save only. */
function progressOf({ levels = [] }: HubGame, save: SaveData | null) {
  const next = save ? levels.find((level) => isOpen(save, levels, level.n) && !isWon(save, level.id)) : undefined;
  const stars = save ? levels.reduce((sum, level) => sum + resultOf(save, level.id).stars, 0) : 0;
  const won = save ? levels.filter((level) => isWon(save, level.id)).length : 0;
  const started = save !== null && levels.length > 0 && (next?.n !== 1 || resultOf(save, levels[0].id).plays > 0);
  return { next, stars, won, started, count: levels.length };
}

function StarCount({ count }: { count: number }) {
  return (
    <span className="flex items-center gap-1" aria-label={shared.stars(count)}>
      <Star className="size-4 fill-sunlight text-sunlight" aria-hidden />
      <span aria-hidden>{count}</span>
    </span>
  );
}

function Cover({ game: { meta, art }, className }: { game: HubGame; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small WebP file that needs no resizing
  return <img src={art.cover.src} width={art.cover.width} height={art.cover.height} alt="" data-cover={meta.id} className={`relative ${className}`} />;
}

function Featured({ game, save }: { game: HubGame; save: SaveData | null }) {
  const { meta } = game;
  const { next, stars, won, started, count } = progressOf(game, save);
  const map = `/games/${meta.id}`;
  return (
    <section
      aria-labelledby="featured"
      data-game={meta.id}
      className="relative mb-6 flex min-h-48 items-center gap-3 overflow-hidden rounded-3xl bg-linear-to-br from-theme-sky to-theme-deep p-4 shadow-press-dark"
    >
      <Ornament game={meta.id} />
      <Cover game={game} className="w-2/5 max-w-48" />
      <div className="relative flex flex-1 flex-col items-start gap-2">
        <h2 id="featured" className="font-title text-3xl font-semibold">
          {meta.name}
        </h2>
        {started ? (
          <>
            <p className="flex items-center gap-3 text-sm font-semibold tabular-nums">
              {next ? text.progress(next.n, count) : text.done}
              <StarCount count={stars} />
            </p>
            <span className="h-2.5 w-full max-w-60 overflow-hidden rounded-full bg-night/50" aria-hidden>
              <span className="block h-full rounded-full bg-sunlight" style={{ width: `${(won / count) * 100}%` }} />
            </span>
          </>
        ) : (
          <p className="text-sm font-semibold">{meta.description}</p>
        )}
        <Link href={next ? `${map}/${next.n}` : map} className="play-button mt-1 min-w-32">
          {started && next ? text.resume : text.play}
        </Link>
      </div>
    </section>
  );
}

function Card({ game, save, place }: { game: HubGame; save: SaveData | null; place: number }) {
  const { meta, levels } = game;
  const { next, stars, started, count } = progressOf(game, save);
  const body = (
    <>
      <div className="relative flex h-32 items-center justify-center overflow-hidden">
        <Ornament game={meta.id} />
        {/* The cover leans when the card is pointed at or pressed. */}
        <m.span className="relative" variants={{ lift: { scale: 1.12, rotate: -6 } }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
          <Cover game={game} className="size-28" />
        </m.span>
      </div>
      <div className="flex flex-1 flex-col bg-night/45 px-3 py-2 text-xs">
        <h3 className="font-title text-xl font-semibold">{meta.name}</h3>
        {!levels ? (
          <p>{text.soon}</p>
        ) : (
          <p className="flex justify-between gap-2 tabular-nums">
            <span>{started && !next ? text.done : text.short(next?.n ?? 1, count)}</span>
            <StarCount count={stars} />
          </p>
        )}
      </div>
    </>
  );
  const box = "flex h-full flex-col overflow-hidden rounded-3xl bg-linear-to-b from-theme-sky to-theme-deep shadow-press-dark";
  return (
    <m.li
      data-game={meta.id}
      className={levels ? undefined : "col-span-full"}
      // Cards are dealt one after another. Only movement, so they are never hidden without it.
      initial={{ y: 24, scale: 0.92 }}
      animate={{ y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 18, delay: place * 0.06 }}
      whileHover={levels ? "lift" : undefined}
      whileTap={levels ? "lift" : undefined}
    >
      {levels ? (
        <Link href={`/games/${meta.id}`} className={`play-focus ${box} transition hover:-translate-y-1 active:translate-y-1 active:shadow-none`}>
          {body}
        </Link>
      ) : (
        <div className={box}>{body}</div>
      )}
    </m.li>
  );
}

export function Home() {
  const save = useSave();
  const featured = lastPlayed(save);
  const coins = save ? walletOf(save).coins : null;
  return (
    <div className="play-screen min-h-dvh bg-night">
      <SaveWarning />
      <div className="mx-auto max-w-4xl px-4 pt-4 pb-12">
        <header className="mb-4 flex items-center justify-between gap-3">
          <div>
            <SecretTitle className="font-title text-3xl font-semibold">{text.title}</SecretTitle>
            <p className="text-sm text-haze">{text.tagline}</p>
          </div>
          {coins !== null && (
            <p className="flex items-center gap-1.5 rounded-full bg-dusk py-1 pr-3 pl-1.5 font-semibold tabular-nums" aria-label={shared.coins(coins)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file */}
              <img src={coin.src} alt="" className="size-7" />
              <span aria-hidden>{coins}</span>
            </p>
          )}
        </header>
        <main>
          <Featured game={featured} save={save} />
          <h2 className="mb-3 font-title text-xl font-semibold">{text.more}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {games
              .filter((game) => game !== featured)
              .sort((a, b) => Number(!a.levels) - Number(!b.levels))
              .map((game, i) => (
                <Card key={game.meta.id} game={game} save={save} place={i} />
              ))}
          </ul>
        </main>
      </div>
    </div>
  );
}
