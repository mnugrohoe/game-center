import coin from "../art/coin.webp";
import gem from "../art/gem.webp";
import { cn } from "../cn";
import { text } from "./i18n";

/** Both currencies, always in the same order: coins, then gems. */
export function Balance({ coins, gems, className }: { coins: number; gems: number; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 font-semibold tabular-nums", className)}>
      {([[coin, coins, text.coins(coins)], [gem, gems, text.gems(gems)]] as const).map(([art, amount, label]) => (
        <span key={art.src} className="flex items-center gap-1" title={label}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file */}
          <img src={art.src} alt="" className="size-5" />
          <span aria-label={label}>{amount}</span>
        </span>
      ))}
    </p>
  );
}
