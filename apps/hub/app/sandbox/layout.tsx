"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { isSandboxOpen } from "@/lib/cheat";

const never = () => () => {};

/** Developer tools. Nothing below this folder may touch a player's progress. */
export default function SandboxLayout({ children }: { children: ReactNode }) {
  const open = useSyncExternalStore(never, isSandboxOpen, () => null);
  if (open === null) return null;
  if (open) return children;
  return (
    <main className="play-screen flex min-h-dvh flex-col items-center justify-center gap-4 bg-night p-6 text-center">
      <h1 className="text-2xl font-bold">Nothing here</h1>
      <Link href="/" className="play-button">
        Go to the games
      </Link>
    </main>
  );
}
