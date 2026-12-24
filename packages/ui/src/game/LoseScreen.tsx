"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Panel } from "./Panel";

/**
 * A lost try, in the same frame as a win: playing on is the big button, under it starting over, and under the panel
 * the win streak that is at stake. Calm: nothing flies, and the buttons work at once.
 */
export function LoseScreen({
  title, sign, game, close, balance, footer, children,
}: {
  title: string;
  sign: string;
  /** Colours the screen, see styles.css. */
  game: string;
  close: ReactNode;
  balance?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Enter goes on with the try: without this the close button, the first one, would have the focus.
    dialog?.querySelector<HTMLElement>("[data-onward]:not(:disabled)")?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      data-game={game}
      aria-label={title}
      onCancel={(event) => event.preventDefault()}
      className="play-screen m-0 h-dvh max-h-none w-full max-w-none animate-win overflow-x-hidden overflow-y-auto bg-theme-deep p-0 text-center backdrop:bg-transparent"
    >
      <div className="flex min-h-full flex-col items-center justify-center gap-3 px-4 py-3">
        {balance}
        <Panel sign={sign} close={close}>
          <h2 className="font-title text-3xl font-semibold text-theme-sky">{title}</h2>
          {children}
        </Panel>
        {footer}
      </div>
    </dialog>
  );
}
