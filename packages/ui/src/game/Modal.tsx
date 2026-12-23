"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "../cn";

/** The browser's own dialog: it keeps the focus inside and blocks the page behind it. */
export function Modal({
  title, top, late = false, onClose, children,
}: {
  title: string;
  top?: ReactNode;
  /** Come in after the board has celebrated. */
  late?: boolean;
  onClose?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      className={cn(
        "play-screen m-auto w-80 max-w-[calc(100vw-2rem)] animate-appear overflow-hidden rounded-3xl border border-haze/20 bg-dusk p-6 text-center backdrop:animate-appear backdrop:bg-night/80",
        late && "[animation-delay:700ms] backdrop:[animation-delay:700ms]",
      )}
    >
      {top}
      <h2 className="mb-3 font-title text-2xl font-semibold">{title}</h2>
      <div className="flex flex-col gap-3">{children}</div>
    </dialog>
  );
}
