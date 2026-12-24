"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import star from "../art/star.webp";
import emptyStar from "../art/star-empty.webp";
import type { ArtImage, Flight } from "../types";
import { cn } from "../cn";
import { flightOf } from "./flight";

/** How many pieces fly, by stars: a win with Auto-solve gets one star and stays small. */
const PIECES = [0, 10, 18, 30];
const COUNT_MS = 900;
const COUNT_FROM_MS = 600;

const stillness = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  title, praise, stars, score, scoreLabel, pieces = [], flight = "burst", game, children,
}: {
  title: string;
  praise: string;
  stars: number;
  score?: number;
  scoreLabel?: string;
  pieces?: readonly ArtImage[];
  flight?: Flight;
  /** Colours the screen, see styles.css. */
  game: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [skipped, setSkipped] = useState(false);
  // Tapped, or less motion wished for: everything is already in its place.
  const still = useReducedMotion();
  const rest = skipped || still === true;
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
      className="play-screen m-0 h-dvh max-h-none w-full max-w-none animate-win overflow-x-hidden overflow-y-auto bg-theme-deep p-0 text-center backdrop:bg-transparent"
    >
      <div className="relative flex min-h-full flex-col items-center justify-center overflow-hidden px-4 py-6">
        <span aria-hidden className={cn("win-rays pointer-events-none absolute top-1/4 left-1/2 size-[60rem] -translate-1/2 rounded-full", stars === 3 && "animate-rays")} />
        {/* A tap mounts these again, already in their places. */}
        <span key={rest ? "rest" : "fly"} aria-hidden className="pointer-events-none absolute inset-0">
          {Array.from({ length: count }, (_, i) => {
            const { initial, animate, transition } = flightOf(flight, i, count);
            return (
              <m.img
                key={i}
                src={pieces[i % pieces.length].src}
                alt=""
                className="absolute top-1/4 left-1/2 -ml-3"
                style={{ width: `${1.25 + (i % 4) * 0.4}rem` }}
                initial={rest ? false : initial}
                animate={animate}
                transition={transition}
              />
            );
          })}
        </span>

        <div key={rest ? "shown" : "drop"} aria-hidden className="relative flex items-center justify-center">
          {[1, 2, 3].map((n) => (
            <m.img
              key={n}
              src={(n <= stars ? star : emptyStar).src}
              alt=""
              className={cn(n === 2 ? "w-32" : "mt-8 w-24")}
              initial={rest ? false : { opacity: 0, scale: 2.6, rotate: 0 }}
              animate={{ opacity: 1, scale: 1, rotate: (n - 2) * 12 }}
              transition={{ type: "spring", stiffness: 260, damping: 15, delay: 0.45 + n * 0.15 }}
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
              <Count to={score} done={rest} />
              <span className="sr-only">{`${scoreLabel} ${score}`}</span>
            </p>
          )}
          {children}
        </div>
      </div>
    </dialog>
  );
}
