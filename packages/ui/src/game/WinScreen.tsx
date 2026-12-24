"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { Panel } from "./Panel";
import star from "../art/star.webp";
import emptyStar from "../art/star-empty.webp";
import type { ArtImage, Flight } from "../types";
import { cn } from "../cn";
import { flightOf } from "./flight";
import { text } from "./i18n";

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
 * The reward of a win, over the whole screen, laid out like the win screens players know: a framed panel with the level
 * on a sign, a close button on its corner, the stars in an arc, the score on a plate, and two buttons side by side.
 * Behind it rays and the game's own pieces. It plays once; a tap ends it, and the buttons work from the start.
 */
export function WinScreen({
  title, sign, praise, stars, score, scoreLabel, pieces = [], flight = "burst", game, close, actions, footer, children, seen, onLook,
}: {
  /** Shown again after a look at the board: everything is already in its place. */
  seen?: boolean;
  /** Leaves this screen for a look at the board. */
  onLook: () => void;
  title: string;
  /** What the sign on top of the panel says. */
  sign: string;
  praise: string;
  stars: number;
  score?: number;
  scoreLabel?: string;
  pieces?: readonly ArtImage[];
  flight?: Flight;
  /** Colours the screen, see styles.css. */
  game: string;
  /** The round button on the corner of the panel. */
  close: ReactNode;
  /** The two buttons at the bottom: again on the left, onwards on the right. */
  actions: ReactNode;
  /** Under the panel. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [skipped, setSkipped] = useState(seen === true);
  // Tapped, or less motion wished for: everything is already in its place.
  const still = useReducedMotion();
  const rest = skipped || still === true;
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Enter goes onwards: without this the close button, the first one, would have the focus.
    dialog?.querySelector<HTMLElement>("[data-onward]")?.focus();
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
      // Escape, and the device's back button, do what the close button does: leave for the map.
      onCancel={(event) => {
        event.preventDefault();
        ref.current?.querySelector<HTMLElement>("[data-close]")?.click();
      }}
      onPointerDown={skip}
      className="play-screen m-0 h-dvh max-h-none w-full max-w-none animate-win overflow-x-hidden overflow-y-auto bg-theme-deep p-0 text-center backdrop:bg-transparent"
    >
      <div className="relative flex min-h-full flex-col items-center justify-center overflow-hidden px-4 py-2">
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

        <Panel sign={sign} close={close}>
              <div key={rest ? "shown" : "drop"} aria-hidden className="flex items-start justify-center gap-1">
                {[1, 2, 3].map((n) => (
                  <m.img
                    key={n}
                    src={(n <= stars ? star : emptyStar).src}
                    alt=""
                    className={cn("size-18", n !== 2 && "mt-3")}
                    initial={rest ? false : { opacity: 0, scale: 2.6, rotate: 0 }}
                    animate={{ opacity: 1, scale: 1, rotate: (n - 2) * 12 }}
                    transition={{ type: "spring", stiffness: 260, damping: 15, delay: 0.45 + n * 0.15 }}
                  />
                ))}
              </div>
              <p className="animate-ribbon font-title text-3xl font-semibold text-theme-sky">{praise}</p>
              <h2 className="sr-only">{title}</h2>
              {score !== undefined && (
                <div className="w-full max-w-56">
                  <p aria-hidden className="font-title text-lg font-semibold text-theme-sky">{scoreLabel}</p>
                  <p className="rounded-xl bg-theme-sky py-1 font-title text-4xl font-semibold text-mist tabular-nums shadow-block">
                    <Count to={score} done={rest} />
                    <span className="sr-only">{`${scoreLabel} ${score}`}</span>
                  </p>
                </div>
              )}
              {children}
              <div className="mt-2 grid w-full grid-cols-2 gap-3">{actions}</div>
              <button type="button" onClick={onLook} className="play-focus -mb-2 rounded-full px-4 py-2 text-xs underline underline-offset-4">
                {text.showBoard}
              </button>
        </Panel>
        {footer && <div className="relative mt-3 flex w-full justify-center">{footer}</div>}
      </div>
    </dialog>
  );
}
