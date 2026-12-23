import { cn } from "../cn";

/** The more stars, the higher the sun gets. */
const HEIGHT = ["translate-y-14", "translate-y-14", "translate-y-7", "translate-y-0"];

/** The reward of a win: the sun comes up over the hills, once. */
export function Sunrise({ stars, className }: { stars: number; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-linear-to-t from-dawn to-dusk", className)} aria-hidden>
      <div className={cn("absolute inset-x-0 top-5 flex justify-center", HEIGHT[stars])}>
        <span className="size-20 animate-sunrise rounded-full bg-sunlight ring-12 ring-sunlight/25" />
      </div>
      <Hills className="absolute inset-x-0 bottom-0 h-12 w-full" />
    </div>
  );
}

export function Hills({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden>
      <path d="M0 34 Q 70 4 160 28 T 320 20 T 400 30 V 60 H 0 Z" className="fill-dusk" />
      <path d="M0 48 Q 100 22 210 44 T 400 40 V 60 H 0 Z" className="fill-night" />
    </svg>
  );
}
