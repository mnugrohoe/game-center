import type { ReactNode } from "react";

/** The framed panel of a level's end: the level on a sign on top, a round button on the corner. */
export function Panel({ sign, close, children }: { sign: string; close: ReactNode; children: ReactNode }) {
  return (
    <div className="relative mt-5 w-full max-w-88">
      {/* The sign and the close button sit on the frame. */}
      <p className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 rounded-full border-4 border-mist bg-sunlight px-6 py-1 font-title text-2xl font-semibold whitespace-nowrap text-night shadow-press">
        {sign}
      </p>
      <div className="absolute -top-3 -right-1 z-10">{close}</div>
      <div className="win-frame rounded-4xl p-2 shadow-press-dark">
        <div className="flex flex-col items-center gap-2 rounded-3xl bg-mist px-4 pt-8 pb-4 text-night">{children}</div>
      </div>
    </div>
  );
}
