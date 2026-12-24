import type { TargetAndTransition, Transition } from "motion/react";
import type { Flight } from "../types";

interface Path {
  initial: TargetAndTransition;
  animate: TargetAndTransition;
  transition: Transition;
}

/** Where piece `i` comes to rest: the same places every time, no chance in rendering. In vmin from the burst. */
function restOf(i: number, count: number) {
  const angle = (i / count) * 2 * Math.PI + (i % 3) * 0.2;
  const far = 34 + ((i * 37) % 30);
  return { x: Math.cos(angle) * far, y: Math.sin(angle) * far * 1.5, turn: ((i * 71) % 180) - 90 };
}

const vmin = (n: number): string => `${n.toFixed(1)}vmin`;

/** How one piece of a game gets to its place. Each game moves in its own way. */
export function flightOf(flight: Flight, i: number, count: number): Path {
  const { x, y, turn } = restOf(i, count);
  const delay = 0.5 + (i % 6) * 0.04;
  const end = { x: vmin(x), y: vmin(y), rotate: turn, rotateY: 0, scale: 1, opacity: 0.9 };
  const start = { x: vmin(0), y: vmin(0), rotate: 0, rotateY: 0, scale: 0.3, opacity: 0 };
  const spring: Transition = { type: "spring", stiffness: 90, damping: 14, delay };
  switch (flight) {
    // Blocks fall in from above and bounce into place.
    case "stack":
      return { initial: { ...start, x: end.x, y: vmin(y - 90), scale: 1 }, animate: end, transition: { ...spring, damping: 11 } };
    // Crowns come down slowly, swaying.
    case "rain":
      return {
        initial: { ...start, x: end.x, y: vmin(-80), scale: 1 },
        animate: { ...end, rotate: [0, -25, 25, turn / 3] },
        transition: { duration: 1.6, ease: "easeOut", delay },
      };
    // Suns and moons swing out along a curve.
    case "orbit":
      return {
        initial: start,
        animate: { ...end, x: [vmin(0), vmin(-y * 0.8), end.x], y: [vmin(0), vmin(x * 0.8), end.y], rotate: 360 },
        transition: { duration: 1.4, ease: "easeInOut", delay },
      };
    // Cards turn over as they fly.
    case "flip":
      return { initial: { ...start, rotateY: 540, transformPerspective: 400 }, animate: { ...end, transformPerspective: 400 }, transition: { duration: 1.2, ease: "easeOut", delay } };
    // Pegs rise from below, one after another.
    case "rise":
      return { initial: { ...start, x: end.x, y: vmin(90), scale: 1 }, animate: end, transition: { ...spring, delay: 0.5 + i * 0.02 } };
    default:
      return { initial: start, animate: end, transition: spring };
  }
}
