"use client";

/** A shape per color, for the player who turned on "Color patterns". Shared by every game that tells things by color. */
import { cn } from "../../cn";
import { useUser } from "../../user";

/** Drawn in a box of 20 by 20 with a round line; as many shapes as the most colors any board has. */
export const MOTIFS = [
  "M10 8a2 2 0 1 0 .1 0",
  "M5 10h10",
  "M6 14l8-8",
  "M10 5v10M5 10h10",
  "M10 6l4 8H6Z",
  "M10 5a5 5 0 1 0 .1 0",
  "M10 5v10",
  "M6 6l8 8M14 6l-8 8",
  "M6 6h8v8H6Z",
  "M6 12l4-4 4 4",
];

export const usePatterns = () => useUser()?.patterns ?? false;

export function Motif({ index, className }: { index: number; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={cn("pointer-events-none fill-none stroke-night", className)} strokeWidth="2.5" strokeLinecap="round" aria-hidden>
      <path d={MOTIFS[index % MOTIFS.length]} />
    </svg>
  );
}
