/** Sets of digits as bit masks. */
export const bit = (digit: number): number => 1 << (digit - 1);
export const count = (mask: number): number => {
  let n = 0;
  for (let m = mask; m; m &= m - 1) n++;
  return n;
};
export const digitsOf = (mask: number): number[] => {
  const digits: number[] = [];
  for (let m = mask; m; m &= m - 1) digits.push(32 - Math.clz32(m & -m));
  return digits;
};
