/** 2 = symbol and color, 3 = count as well, 4 = texture as well. */
export type Features = 2 | 3 | 4;

/** Every card that uses the first features only; the others stay at their first value, texture at solid. */
export function deck(features: Features): string[] {
  const three = [0, 1, 2];
  return three.flatMap((symbol) => three.flatMap((color) =>
    (features > 3 ? three : [2]).flatMap((texture) =>
      (features > 2 ? three : [0]).map((count) => `${symbol}${color}${texture}${count}`))));
}
