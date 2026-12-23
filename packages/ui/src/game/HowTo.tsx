"use client";

import { useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "../cn";
import type { HowToStep } from "./definition";
import { text } from "./i18n";
import { Modal } from "./Modal";

/** Pixels a finger has to move sideways to turn the page. */
const SWIPE = 40;

/** One rule per page, shown on small copies of the real board. */
export function HowTo({ steps, onClose }: { steps: readonly HowToStep[]; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const touchedAt = useRef<number | null>(null);
  const step = steps[page];
  const last = page === steps.length - 1;
  const turn = (by: number) => setPage((now) => Math.max(0, Math.min(steps.length - 1, now + by)));

  return (
    <Modal title={text.help} onClose={onClose}>
      <div
        className="touch-pan-y"
        onTouchStart={(event) => {
          touchedAt.current = event.touches[0].clientX;
        }}
        onTouchEnd={(event) => {
          if (touchedAt.current === null) return;
          const moved = event.changedTouches[0].clientX - touchedAt.current;
          touchedAt.current = null;
          if (Math.abs(moved) >= SWIPE) turn(moved < 0 ? 1 : -1);
        }}
      >
        <div key={page} className="flex h-36 flex-col items-center justify-center gap-4">
          {step.pictures.map(({ alt, mark, show }) => (
            <div key={alt} className="flex items-center gap-3">
              {mark && (
                <span
                  aria-hidden
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full text-night",
                    mark === "right" ? "bg-mist" : "bg-red-400",
                  )}
                >
                  {mark === "right" ? <Check className="size-5" strokeWidth={3} /> : <X className="size-5" strokeWidth={3} />}
                </span>
              )}
              <div role="img" aria-label={mark ? `${text[mark]}: ${alt}` : alt}>
                <div inert>{show}</div>
              </div>
            </div>
          ))}
        </div>
        <p aria-live="polite" className="flex min-h-12 items-center justify-center text-balance">
          <span>
            <span className="sr-only">{text.step(page + 1, steps.length)} </span>
            {step.text}
          </span>
        </p>
      </div>
      <div aria-hidden className="flex justify-center gap-2">
        {steps.map(({ text: line }, i) => (
          <span key={line} className={cn("h-2 rounded-full transition-all", i === page ? "w-5 bg-sunlight" : "w-2 bg-haze/50")} />
        ))}
      </div>
      <button type="button" className="play-button" onClick={() => (last ? onClose() : turn(1))}>
        {last ? text.gotIt : text.nextStep}
      </button>
      <div className="flex justify-between">
        <button type="button" className={cn("play-button-quiet", page === 0 && "invisible")} onClick={() => turn(-1)}>
          {text.back}
        </button>
        <button type="button" className={cn("play-button-quiet", last && "invisible")} onClick={onClose}>
          {text.skip}
        </button>
      </div>
    </Modal>
  );
}
