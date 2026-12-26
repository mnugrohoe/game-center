"use client";

import { cn } from "@game-center/ui/cn";
import { Motif, usePatterns } from "@game-center/ui/components/ui/Motif";
import { localize, type BoardProps, beat } from "@game-center/ui/game";
import { keyOf, type TrioPuzzle, type Triple } from "../lib/reason";
import type { TrioBoard, TrioMove } from "../lib/rules";
import type { CardType } from "../lib/types";
import cardBlock from "../art/card.webp";
import { symbolOf } from "./symbols";

const text = localize({
  en: {
    card: ({ count, texture, color, symbol }: CardType) =>
      `${count} ${texture} ${color} ${{ diamond: "diamond", hourglass: "hourglass", love: "heart" }[symbol]}${count > 1 ? "s" : ""}`,
    useless: "in no trio left",
    hinted: "hint",
    foundOf: (n: number, all: number) => `${n} of ${all} trios found`,
  },
});

/** The block of a card, stretched from one image: the corners stay, the middle grows. */
// The image has a clear margin of its own; the outset lets the visible block fill its box.
const block = (corner: number, outset: number) =>
  ({ borderStyle: "solid", borderWidth: 0, borderImage: `url(${cardBlock.src}) 25% fill / ${corner}px / ${outset}px` }) as const;
const CARD = block(20, 3);
const SLOT = block(16, 2.5);

/** The symbols of one card. Sizes follow the width of the nearest container. */
function Symbols({ card, size, plain }: { card: CardType; size: string; plain?: boolean }) {
  const patterns = usePatterns();
  return (
  <span className="relative flex w-full items-center justify-center">
    {/* The color once more as a shape, left of the symbols, which shrink to make room for it. */}
    {patterns && !plain && <Motif index={{ orange: 5, green: 3, purple: 4 }[card.color]} className="absolute top-1/2 left-0 aspect-square w-1/4 -translate-y-1/2" />}
    {Array.from({ length: card.count }, (_, i) => (
      // The images have room around the symbol, so they may overlap a little.
      // eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file
      <img key={i} src={symbolOf(card)} alt="" className="aspect-square shrink-0" style={{ width: patterns && !plain ? "26cqw" : size, marginInline: "-3cqw" }} />
    ))}
  </span>
  );
}

/** One place to fill per trio of the target; a small upright card with the three below each other. */
function Slot({ cards, set, again }: { cards: CardType[]; set?: Triple; again: boolean }) {
  return (
    <li
      className={cn(
        "@container flex h-18 max-w-14 flex-1 flex-col justify-evenly rounded-xl",
        set ? "animate-pop" : "border-2 border-dashed border-haze/40",
        again && "ring-3 ring-sunlight",
      )}
      style={set && SLOT}
    >
      {set?.map((place) => (
        <span key={place} role="img" aria-label={text.card(cards[place])}>
          {/* a found trio needs no telling apart, and its small card has no room */}
          <Symbols card={cards[place]} size="31cqw" plain />
        </span>
      ))}
    </li>
  );
}

/** The player's board. The third card that is picked submits the three. */
export function PlayBoard({ puzzle, board, rules, onMove, wrong, hinted, won }: BoardProps<TrioPuzzle, TrioBoard, TrioMove>) {
  const { cards } = puzzle;
  const { picked, found, last } = board;
  const slots = Math.max(rules.target ?? 0, found.length);
  const answer = (place: number) => (last?.cards.includes(place) ? last.result : null);

  return (
    <div className="flex flex-col gap-2">
      {slots > 0 && (
        <ul aria-label={text.foundOf(found.length, slots)} className="flex justify-center gap-2">
          {Array.from({ length: slots }, (_, i) => (
            <Slot
              key={found[i] ? keyOf(found[i]) : i}
              cards={cards}
              set={found[i]}
              again={last?.result === "again" && found[i] !== undefined && keyOf(found[i]) === keyOf(last.cards)}
            />
          ))}
        </ul>
      )}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border-2 border-dusk bg-tray p-2 shadow-press-dark">
        {cards.map((card, place) => {
          const isPicked = picked.includes(place);
          const useless = wrong.has(String(place));
          const isHinted = isPicked && hinted !== null;
          const result = answer(place);
          return (
            <button
              key={card.id}
              type="button"
              aria-pressed={isPicked}
              aria-label={[text.card(card), useless && text.useless, isHinted && text.hinted].filter(Boolean).join(", ")}
              onClick={() => onMove({ tap: place })}
              className={cn(
                "idle-piece group play-focus touch-manipulation rounded-lg",
                (won || result === "found") && "animate-hop",
              )}
              style={won ? { animationDelay: `${(Math.floor(place / 3) + (place % 3)) * 40}ms` } : beat(place)}
            >
              {/* Dealt on a wrapper of its own, so that a shake does not deal the card again. */}
              <span className="block animate-deal" style={{ animationDelay: `${place * 40}ms` }}>
                <span
                  style={CARD}
                  className={cn(
                    "@container flex aspect-8/5 items-center justify-center rounded-lg transition",
                    "group-hover:brightness-105 group-active:scale-95",
                    isPicked && "-translate-y-1 ring-3 ring-sunlight",
                    isHinted && "ring-moonlight",
                    result === "wrong" && "animate-shake ring-3 ring-red-400",
                    useless && "opacity-40",
                  )}
                >
                  <Symbols card={card} size="31cqw" />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
