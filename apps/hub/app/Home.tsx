"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { isOpen, isWon, resultOf, type SaveData } from "@game-center/puzzle-core/game";
import { Hills, localize, SaveWarning, text as shared, useSave } from "@game-center/ui/game";
import { games, type HubGame } from "@/lib/games";
import { SecretTitle } from "./SecretTitle";

const text = localize({
  en: {
    title: "Game Center",
    tagline: "Logic puzzles at your own pace.",
    play: "Play",
    resume: "Continue",
    more: "More games",
    progress: (n: number, all: number) => `Level ${n} of ${all}`,
    done: "All levels won",
  },
});

/** The game with levels that was played last; the first one for a new player. */
function lastPlayed(save: SaveData | null): HubGame {
  const withLevels = games.filter((game) => game.levels);
  const at = (game: HubGame): number => save?.sessions[game.meta.id]?.at ?? 0;
  return withLevels.reduce((a, b) => (at(b) > at(a) ? b : a));
}

function Featured({ game: { meta, levels = [] }, save }: { game: HubGame; save: SaveData | null }) {
  const next = save && levels.find((level) => isOpen(save, levels, level.n) && !isWon(save, level.id));
  const stars = save ? levels.reduce((sum, level) => sum + resultOf(save, level.id).stars, 0) : 0;
  const started = save !== null && (next?.n !== 1 || resultOf(save, levels[0].id).plays > 0);
  const map = `/games/${meta.id}`;
  return (
    <section aria-labelledby="featured" className="relative z-10 flex flex-col items-center gap-3 text-center">
      <meta.icon size="2xl" />
      <h2 id="featured" className="font-title text-3xl font-semibold">
        {meta.name}
      </h2>
      <p className="flex min-h-12 max-w-72 items-center text-balance gap-3 font-semibold tabular-nums">
        {!started && meta.description}
        {started && (
          <>
            {next ? text.progress(next.n, levels.length) : text.done}
            <span className="flex items-center gap-1" aria-label={shared.stars(stars)}>
              <Star className="size-4 fill-sunlight text-sunlight" aria-hidden />
              {stars}
            </span>
          </>
        )}
      </p>
      <Link href={next ? `${map}/${next.n}` : map} className="play-button min-w-52">
        {started && next ? text.resume : text.play}
      </Link>
    </section>
  );
}

export function Home() {
  const save = useSave();
  const featured = lastPlayed(save);
  return (
    <div className="play-screen min-h-dvh bg-night">
      <SaveWarning />
      <header className="relative overflow-hidden bg-linear-to-t from-dawn via-dusk via-55% to-night px-4 pt-8 pb-24">
        <SecretTitle className="text-center font-title text-4xl font-semibold">{text.title}</SecretTitle>
        <p className="mt-1 mb-8 text-center text-haze">{text.tagline}</p>
        <Featured game={featured} save={save} />
        <Hills className="absolute inset-x-0 bottom-0 h-16 w-full" />
      </header>
      <main className="mx-auto max-w-4xl px-4 pt-6 pb-12">
        <h2 className="mb-4 text-center font-title text-xl font-semibold">{text.more}</h2>
        <ul className="flex flex-wrap justify-center gap-4">
          {games
            .filter((game) => game !== featured)
            .map(({ meta, accent }) => (
              <li key={meta.id} className="w-36 grow sm:w-40 sm:max-w-56">
                <Link
                  href={`/games/${meta.id}`}
                  className={`play-focus flex h-full flex-col items-center gap-2 rounded-3xl p-4 text-center text-night shadow-press-dark transition hover:-translate-y-1 active:translate-y-1 active:shadow-none ${accent}`}
                >
                  <meta.icon size="xl" />
                  <h3 className="font-title text-xl font-semibold">{meta.name}</h3>
                  <p className="text-sm">{meta.description}</p>
                </Link>
              </li>
            ))}
        </ul>
      </main>
    </div>
  );
}
