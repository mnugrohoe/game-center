/** An area as SVG paths in whole cells: the squares themselves, and the sides where it ends. */

/** One rectangle per run of cells in a row. */
export function squares(width: number, area: readonly number[]): string {
  const inside = new Set(area);
  return area
    .filter((cell) => cell % width === 0 || !inside.has(cell - 1))
    .map((start) => {
      let long = 1;
      while ((start + long) % width !== 0 && inside.has(start + long)) long++;
      return `M${start % width} ${Math.floor(start / width)}h${long}v1h-${long}z`;
    })
    .join("");
}

export function outline(width: number, area: readonly number[]): string {
  const inside = new Set(area);
  return area
    .map((cell) => {
      const [x, y] = [cell % width, Math.floor(cell / width)];
      return [
        inside.has(cell - width) ? "" : `M${x} ${y}h1`,
        x < width - 1 && inside.has(cell + 1) ? "" : `M${x + 1} ${y}v1`,
        inside.has(cell + width) ? "" : `M${x} ${y + 1}h1`,
        x > 0 && inside.has(cell - 1) ? "" : `M${x} ${y}v1`,
      ].join("");
    })
    .join("");
}
