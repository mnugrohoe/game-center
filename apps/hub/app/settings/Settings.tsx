"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { setPatterns, useUser } from "@game-center/ui/user";

export function Settings() {
  const user = useUser();
  return (
    <main className="play-screen min-h-dvh bg-night p-4">
      <div className="mx-auto flex max-w-md flex-col gap-5">
        <header className="flex items-center gap-1">
          <Link href="/" aria-label="Game Center" className="play-icon-button">
            <ChevronLeft className="size-6" aria-hidden />
          </Link>
          <h1 className="font-title text-xl font-semibold">Settings</h1>
        </header>
        <section aria-labelledby="player" className="rounded-2xl bg-dusk px-4 py-3">
          <h2 id="player" className="text-sm text-haze">
            Playing as
          </h2>
          <p className="min-h-7 font-title text-xl font-semibold">{user?.id}</p>
          <p className="text-sm text-haze">A guest. Progress stays in this browser.</p>
        </section>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-2xl bg-dusk px-4 py-3">
          <span>
            <span className="block font-semibold">Color patterns</span>
            <span className="block text-sm text-haze">Adds a mark to each color, so you can tell them apart without seeing color.</span>
          </span>
          <input
            type="checkbox"
            checked={user?.patterns ?? false}
            disabled={!user}
            onChange={(event) => setPatterns(event.target.checked)}
            className="play-focus size-6 shrink-0 accent-sunlight"
          />
        </label>
      </div>
    </main>
  );
}
