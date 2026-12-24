import { Check } from "lucide-react";
import { STREAK } from "@game-center/puzzle-core/game";
import gem from "../art/gem.webp";
import { cn } from "../cn";
import { text } from "./i18n";
import { TOOL_ICONS } from "./tools";

/** The links from one step to the next: seen from the front and from the side in turn, each hooked into the last. */
function Chain({ lit }: { lit: boolean }) {
  const colour = lit ? "border-sunlight" : "border-tile";
  return (
    <span aria-hidden className="absolute top-3.5 right-1/2 flex w-full -translate-y-1/2 items-center justify-center px-2.5">
      {[0, 1, 2, 3, 4].map((link) => (
        <span
          key={link}
          className={cn("-mx-0.5 shrink-0 rounded-full", colour, link % 2 === 0 ? "h-3 w-3.5 border-[3px]" : "h-0 w-3 border-t-4")}
        />
      ))}
    </span>
  );
}

/** New levels won in a row as a chain of five steps, with each step's gift hanging from it. */
export function StreakTrack({ count }: { count: number }) {
  const done = count === 0 ? 0 : ((count - 1) % STREAK.length) + 1;
  return (
    <div className="w-full max-w-88 rounded-2xl bg-night px-2 py-2 text-mist">
      <p className="font-title font-semibold">{text.streak(count)}</p>
      <ol className="isolate mt-1.5 grid grid-cols-5">
        {STREAK.map((gift, i) => {
          const Icon = TOOL_ICONS.find(([tool]) => tool === gift.tool)?.[1];
          const name = gift.tool ? text.tools[gift.tool].name : gift.gems ? text.gems(gift.gems) : text.noGift;
          const got = i < done;
          return (
            // Each step lies on the one after it, so the links run in under the number before them.
            <li key={i} title={text.streakStep(i + 1, name, got)} className="relative flex flex-col items-center" style={{ zIndex: STREAK.length - i }}>
              {i > 0 && <Chain lit={got} />}
              <span
                aria-hidden
                className={cn(
                  "relative flex size-7 items-center justify-center rounded-full border-2 font-title text-sm font-semibold",
                  got ? "border-mist bg-sunlight text-night" : "border-tile bg-dusk text-haze",
                )}
              >
                {got ? <Check className="size-4" /> : i + 1}
              </span>
              {(gift.tool || gift.gems) && (
                <>
                  <span aria-hidden className={cn("h-1.5 w-0.5", got ? "bg-sunlight" : "bg-tile")} />
                  <span
                    aria-hidden
                    className={cn("flex size-9 items-center justify-center rounded-t-md rounded-b-xl", got ? "bg-tile" : "bg-dusk")}
                  >
                    {Icon ? (
                      <Icon className="size-5" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file
                      <img src={gem.src} alt="" className="size-6" />
                    )}
                  </span>
                </>
              )}
              <span className="sr-only">{text.streakStep(i + 1, name, got)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
