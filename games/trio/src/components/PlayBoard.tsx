"use client";

import { cn } from "@game-center/ui/cn";
import { localize, type BoardProps, beat } from "@game-center/ui/game";
import { keyOf, type TrioPuzzle, type Triple } from "../lib/reason";
import type { TrioBoard, TrioMove } from "../lib/rules";
import type { CardType } from "../lib/types";
import SymbolRenderer from "./Shape";

const text = localize({
  en: {
    card: ({ count, texture, color, symbol }: CardType) =>
      `${count} ${texture} ${color} ${{ diamond: "diamond", hourglass: "hourglass", love: "heart" }[symbol]}${count > 1 ? "s" : ""}`,
    useless: "in no trio left",
    hinted: "hint",
    foundOf: (n: number, all: number) => `${n} of ${all} trios found`,
  },
});

/** The symbols of one card. Sizes follow the width of the nearest container. */
const Symbols = ({ card, size }: { card: CardType; size: string }) => (
  <SymbolRenderer symbol={card.symbol} color={card.color} texture={card.texture} count={card.count} size={size} />
);

/** One place to fill per trio of the target; a small upright card with the three below each other. */
function Slot({ cards, set, again }: { cards: CardType[]; set?: Triple; again: boolean }) {
  return (
    <li
      className={cn(
        "@container flex h-19 max-w-14 flex-1 flex-col justify-evenly rounded-xl",
        set ? "animate-pop bg-mist" : "border-2 border-dashed border-haze/40",
        again && "ring-3 ring-sunlight",
      )}
    >
      {set?.map((place) => (
        <span key={place} role="img" aria-label={text.card(cards[place])}>
          <Symbols card={cards[place]} size="25cqw" />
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
    <div className="flex flex-col gap-3">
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
      <div className="grid grid-cols-3 gap-2">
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
                "idle-piece group play-focus touch-manipulation rounded-2xl",
                (won || result === "found") && "animate-hop",
              )}
              style={won ? { animationDelay: `${(Math.floor(place / 3) + (place % 3)) * 40}ms` } : beat(place)}
            >
              <span
                className={cn(
                  "@container flex aspect-8/5 items-center justify-center rounded-2xl bg-mist transition",
                  "group-hover:brightness-105 group-active:scale-95",
                  isPicked && "-translate-y-1 ring-3 ring-sunlight",
                  isHinted && "ring-moonlight",
                  result === "wrong" && "animate-shake ring-3 ring-red-400",
                  useless && "opacity-40",
                )}
              >
                <Symbols card={card} size="26cqw" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
