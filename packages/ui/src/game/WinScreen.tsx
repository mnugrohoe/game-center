"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import star from "../art/star.webp";
import emptyStar from "../art/star-empty.webp";
import type { ArtImage } from "../types";
import { cn } from "../cn";

/** How many pieces fly, by stars: a win with Auto-solve gets one star and stays small. */
const PIECES = [0, 10, 18, 30];
const COUNT_MS = 900;
const COUNT_FROM_MS = 900;

const stillness = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The same places every time: no chance in rendering. */
function placeOf(i: number, count: number): CSSProperties {
  const angle = (i / count) * 2 * Math.PI + (i % 3) * 0.2;
  const far = 34 + ((i * 37) % 30);
  return {
    "--fly-x": `${(Math.cos(angle) * far).toFixed(1)}vmin`,
    "--fly-y": `${(Math.sin(angle) * far * 1.5).toFixed(1)}vmin`,
    "--fly-turn": `${((i * 71) % 180) - 90}deg`,
    width: `${1.25 + (i % 4) * 0.4}rem`,
    animationDelay: `${700 + (i % 6) * 40}ms`,
  } as CSSProperties;
}

/** The number runs up once; a tap or the wish for less motion shows it at once. */
function Count({ to, done }: { to: number; done: boolean }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (done) return;
    let frame = 0;
    const start = performance.now() + COUNT_FROM_MS;
    const run = (now: number) => {
      const part = stillness() ? 1 : Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      setValue(Math.round(to * part));
      if (part < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [to, done]);
  return <span aria-hidden>{done ? to : value}</span>;
}

/**
 * The reward of a win, over the whole screen: rays, the game's own pieces, the stars one by one, and the score.
 * It plays once. A tap ends it, and the buttons work from the start.
 */
export function WinScreen({
  title, praise, stars, score, scoreLabel, pieces = [], game, children,
}: {
  title: string;
  praise: string;
  stars: number;
  score?: number;
  scoreLabel?: string;
  pieces?: readonly ArtImage[];
  /** Colours the screen, see styles.css. */
  game: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [skipped, setSkipped] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const skip = () => {
    setSkipped(true);
    for (const animation of ref.current?.getAnimations({ subtree: true }) ?? []) animation.finish();
  };
  const count = pieces.length ? PIECES[stars] : 0;

  return (
    <dialog
      ref={ref}
      data-game={game}
      aria-label={title}
      onCancel={(event) => event.preventDefault()}
      onPointerDown={skip}
      className="play-screen m-0 h-dvh max-h-none w-full max-w-none animate-win overflow-x-hidden overflow-y-auto bg-theme-deep p-0 text-center backdrop:bg-night"
    >
      <div className="relative flex min-h-full flex-col items-center justify-center overflow-hidden px-4 py-6">
        <span aria-hidden className={cn("win-rays pointer-events-none absolute top-1/4 left-1/2 size-[60rem] -translate-1/2 rounded-full", stars === 3 && "animate-rays")} />
        <span aria-hidden className="pointer-events-none absolute inset-0">
          {Array.from({ length: count }, (_, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- tiny WebP files that need no resizing
            <img key={i} src={pieces[i % pieces.length].src} alt="" className="absolute top-1/4 left-1/2 animate-fly" style={placeOf(i, count)} />
          ))}
        </span>

        <div aria-hidden className="relative flex items-center justify-center">
          {[1, 2, 3].map((n) => (
            // eslint-disable-next-line @next/next/no-img-element -- as above
            <img
              key={n}
              src={(n <= stars ? star : emptyStar).src}
              alt=""
              className={cn("animate-drop", n === 2 ? "w-32" : "mt-8 w-24", n === 1 && "-rotate-12", n === 3 && "rotate-12")}
              style={{ animationDelay: `${800 + n * 220}ms` }}
            />
          ))}
        </div>
        <p className="relative mt-2 w-full max-w-80 animate-ribbon rounded-2xl bg-ribbon px-4 py-3 font-title text-3xl font-semibold shadow-ribbon">
          {praise}
        </p>

        <div className="relative mt-6 flex w-full max-w-80 flex-col gap-2 rounded-3xl bg-mist p-5 text-night">
          <h2 className="font-title text-lg font-semibold">{title}</h2>
          {score !== undefined && (
            <p className="font-title text-5xl font-semibold tabular-nums">
              <Count to={score} done={skipped} />
              <span className="sr-only">{`${scoreLabel} ${score}`}</span>
            </p>
          )}
          {children}
        </div>
      </div>
    </dialog>
  );
}
