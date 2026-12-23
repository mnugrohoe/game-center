"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** The browser's own dialog: it keeps the focus inside and blocks the page behind it. */
export function Modal({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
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
      className="play-screen m-auto w-80 max-w-[calc(100vw-2rem)] rounded-3xl border border-haze/20 bg-dusk p-6 text-center backdrop:bg-night/80"
    >
      <h2 className="mb-3 text-2xl font-bold">{title}</h2>
      <div className="flex flex-col gap-3">{children}</div>
    </dialog>
  );
}
