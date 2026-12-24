import { Check } from "lucide-react";
import { STREAK } from "@game-center/puzzle-core/game";
import gem from "../art/gem.webp";
import { cn } from "../cn";
import { text } from "./i18n";
import { TOOL_ICONS } from "./tools";

/** The five gifts for new levels won in a row, and how many of them are in. */
export function StreakTrack({ count }: { count: number }) {
  const done = count === 0 ? 0 : ((count - 1) % STREAK.length) + 1;
  return (
    <div className="w-full max-w-88 rounded-2xl bg-night px-3 py-2 text-mist">
      <p className="font-title font-semibold">{text.streak(count)}</p>
      <ol className="mt-1.5 grid grid-cols-5 gap-1.5">
        {STREAK.map((gift, i) => {
          const Icon = TOOL_ICONS.find(([tool]) => tool === gift.tool)?.[1];
          const name = gift.tool ? text.tools[gift.tool].name : gift.gems ? text.gems(gift.gems) : text.noGift;
          return (
            <li
              key={i}
              title={text.streakStep(i + 1, name, i < done)}
              className={cn("flex h-9 items-center justify-center rounded-xl", i < done ? "bg-moonlight text-night" : "bg-dusk")}
            >
              {i < done ? (
                <Check className="size-5" aria-hidden />
              ) : Icon ? (
                <Icon className="size-5" aria-hidden />
              ) : gift.gems ? (
                // eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file
                <img src={gem.src} alt="" className="size-6" />
              ) : (
                <span aria-hidden className="font-title text-haze">{i + 1}</span>
              )}
              <span className="sr-only">{text.streakStep(i + 1, name, i < done)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
