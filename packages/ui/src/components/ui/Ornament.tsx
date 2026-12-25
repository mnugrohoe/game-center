import { cn } from "../../cn";

/** A few shapes behind a game's cover, so that each card has its own place. Decoration only. */
const SHAPES: Record<string, string[]> = {
  orbit: [
    "-top-10 -right-10 size-32 rounded-full border-3 border-moonlight/40",
    "top-4 left-4 size-1.5 rounded-full bg-mist",
    "top-11 left-14 size-1 rounded-full bg-mist/70",
  ],
  shikaku: ["-bottom-5 -left-5 h-16 w-20 rounded-2xl bg-game-shikaku/35", "-top-4 -right-3 size-14 rounded-xl bg-sunlight/30"],
  kings: ["inset-2 rounded-2xl border-2 border-sunlight/55"],
  trio: ["top-3 -left-5 h-20 w-14 -rotate-18 rounded-lg bg-mist/15", "-right-4 bottom-2 h-20 w-14 rotate-16 rounded-lg bg-mist/15"],
  pipes: ["-top-5 -left-5 size-20 rounded-full border-8 border-game-pipes/35", "-right-3 bottom-3 h-6 w-20 rounded-full bg-mist/15"],
  sudoku: ["-top-6 -left-6 size-24 rotate-12 rounded-xl border-3 border-game-sudoku/40", "-right-3 -bottom-3 size-12 -rotate-12 rounded-lg bg-mist/15"],
  tower: ["bottom-0 left-3 h-11 w-6 bg-moonlight/30", "bottom-0 left-11 h-7 w-6 bg-moonlight/30"],
  trail: ["-bottom-16 -left-8 h-28 w-48 rounded-full border-4 border-dashed border-mist/35"],
};

export function Ornament({ game }: { game: string }) {
  return (SHAPES[game] ?? []).map((shape) => <span key={shape} aria-hidden className={cn("pointer-events-none absolute", shape)} />);
}
