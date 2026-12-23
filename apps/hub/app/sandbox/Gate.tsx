"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { isSandboxOpen } from "@/lib/cheat";

const never = () => () => {};

export function Gate({ children }: { children: ReactNode }) {
  const open = useSyncExternalStore(never, isSandboxOpen, () => null);
  if (open === null) return null;
  if (open) return children;
  return (
    <main className="play-screen flex min-h-dvh flex-col items-center justify-center gap-4 bg-night p-6 text-center">
      <h1 className="font-title text-2xl font-semibold">Nothing here</h1>
      <Link href="/" className="play-button">
        Back to games
      </Link>
    </main>
  );
}
