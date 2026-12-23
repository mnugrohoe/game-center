"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CHEAT_TAPS, isCheat, openSandbox, pushKey, pushTap } from "@/lib/cheat";

/** The page title. The cheat code, or quick taps on it, open the sandbox. */
export function SecretTitle({ className, children }: { className: string; children: ReactNode }) {
  const router = useRouter();
  const taps = useRef<number[]>([]);
  const enter = () => {
    openSandbox();
    router.push("/sandbox");
  };

  useEffect(() => {
    let keys: string[] = [];
    const onKey = (event: KeyboardEvent) => {
      keys = pushKey(keys, event.key);
      if (!isCheat(keys)) return;
      openSandbox();
      router.push("/sandbox");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <h1
      className={className}
      onClick={() => {
        taps.current = pushTap(taps.current, Date.now());
        if (taps.current.length >= CHEAT_TAPS) enter();
      }}
    >
      {children}
    </h1>
  );
}
