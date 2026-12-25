import { useEffect, useState, type CSSProperties } from "react";

/** How long nothing is touched before the pieces start to stir. */
export const IDLE_MS = 120_000;

/** Places a piece in its game's idle wave: put it beside the `idle-piece` class. */
export const beat = (n: number) => ({ "--beat": n }) as CSSProperties;

/** True while `on` and the player has not tapped or typed for a while. */
export function useIdle(on: boolean): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), IDLE_MS);
    };
    const touched = () => {
      setIdle(false);
      wait();
    };
    wait();
    window.addEventListener("pointerdown", touched, true);
    window.addEventListener("keydown", touched, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", touched, true);
      window.removeEventListener("keydown", touched, true);
      setIdle(false);
    };
  }, [on]);
  return on && idle;
}
