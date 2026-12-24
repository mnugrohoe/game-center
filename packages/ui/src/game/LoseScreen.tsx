"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Panel } from "./Panel";

/** A tap meant for the board must not spend gems or start over. */
const ARM_MS = 500;

/**
 * A lost try, in the same frame as a win: playing on is the big button, under it starting over, and under the panel
 * the win streak that is at stake. Calm: nothing flies. It is seen at once, and takes taps and keys after a moment.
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
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    // Nothing inside can take the focus yet, so no stray Enter presses a button.
    dialog?.showModal();
    const timer = setTimeout(() => setArmed(true), ARM_MS);
    return () => {
      clearTimeout(timer);
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      data-game={game}
      aria-label={title}
      // Escape, and the device's back button, do what the close button does: leave for the map.
      onCancel={(event) => {
        event.preventDefault();
        ref.current?.querySelector<HTMLElement>("[data-close]")?.click();
      }}
      className="play-screen m-0 h-dvh max-h-none w-full max-w-none overflow-x-hidden overflow-y-auto bg-theme-deep p-0 text-center backdrop:bg-transparent"
    >
      <div inert={!armed} className="flex min-h-full flex-col items-center justify-center gap-3 px-4 py-3">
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
