/** Makes boards: one color, then splash after splash poured over it, each hiding part of what is below. */
import { areasOf, besides, type Size, type SplashPuzzle } from "./splash";
import { MAX_AREAS, solve } from "./solve";

/** A smaller piece is too small to tap, so the shape over it takes it. It grows with the fineness of the board. */
export const smallest = ({ width, height }: Size) => Math.max(4, Math.round((width * height) / 120));

/**
 * A splash of paint: a round middle, thin streaks that end in a knob, and drops thrown past some of them. `reach` is
 * the radius of the middle, in cells.
 */
function splat({ width, height }: Size, rng: () => number, reach: number): number[] {
  const [cx, cy] = [width * (0.2 + 0.6 * rng()), height * (0.2 + 0.6 * rng())];
  const count = 6 + Math.floor(rng() * 5);
  const dots = [{ x: cx, y: cy, size: reach }];
  const streaks = Array.from({ length: count }, (_, i) => {
    // spread around the middle, each a little off its even place
    const at = ((i + rng() * 0.7) / count) * Math.PI * 2;
    const long = reach * (1.25 + rng() * 0.75);
    const [dx, dy] = [Math.cos(at), Math.sin(at)];
    dots.push({ x: cx + dx * long, y: cy + dy * long, size: Math.max(1.6, reach * (0.13 + rng() * 0.14)) });
    if (rng() < 0.4) dots.push({ x: cx + dx * long * 1.45, y: cy + dy * long * 1.45, size: Math.max(1.8, reach * 0.14) });
    return { dx, dy, long, thick: Math.max(1, reach * 0.13) };
  });
  return Array.from({ length: width * height }, (_, cell) => cell).filter((cell) => {
    const [x, y] = [(cell % width) + 0.5 - cx, Math.floor(cell / width) + 0.5 - cy];
    return (
      dots.some((dot) => Math.hypot(x + cx - dot.x, y + cy - dot.y) <= dot.size) ||
      streaks.some(({ dx, dy, long, thick }) => {
        const along = x * dx + y * dy;
        // wide where it leaves the middle, thin at the end
        return along > 0 && along <= long && Math.abs(x * dy - y * dx) <= thick * (2.4 - (1.6 * along) / long);
      })
    );
  });
}

export function paint(size: Size, colors: number, shapes: number, rng: () => number): number[] {
  const small = smallest(size);
  const cells = new Array<number>(size.width * size.height).fill(Math.floor(rng() * colors));
  const side = Math.sqrt(size.width * size.height);
  for (let layer = 1; layer < shapes; layer++) {
    // the first splash hides most of what is under it; the later ones are smaller and sit on it
    const reach = side * (layer === 1 ? 0.3 : 0.19 - (0.1 * layer) / shapes) * (0.8 + rng() * 0.4);
    const shape = splat(size, rng, reach);
    if (!shape.length) continue;
    const under = cells[shape[0]];
    const color = (under + 1 + Math.floor(rng() * (colors - 1))) % colors;
    for (const cell of shape) cells[cell] = color;
    const top = new Set(shape);
    for (;;) {
      const scraps = areasOf(size, cells).filter((area) => area.length < small);
      if (!scraps.length) break;
      for (const scrap of scraps) {
        // taken by the splash when it touches it, else by any neighbor
        const beside = scrap.flatMap((cell) => besides(size, cell)).filter((cell) => cells[cell] !== cells[scrap[0]]);
        if (!beside.length) continue;
        const by = cells[beside.find((cell) => top.has(cell)) ?? beside[0]];
        for (const cell of scrap) cells[cell] = by;
      }
    }
  }
  return cells;
}

/** A board whose shortest way is known and at least 3 taps, or null: then try the next seed. */
export function makeBoard(size: Size, colors: number, shapes: number, rng: () => number): SplashPuzzle | null {
  const cells = paint(size, colors, shapes, rng);
  const areas = areasOf(size, cells);
  if (areas.length > MAX_AREAS || areas.some((area) => area.length < smallest(size))) return null;
  const way = solve(size, cells);
  if (!way || way.length < 3) return null;
  return { width: size.width, height: size.height, colors, cells, shortest: way.length };
}
