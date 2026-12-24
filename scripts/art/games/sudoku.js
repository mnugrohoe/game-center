import { box, group, place } from "../kit.js";
import { base, digit, icon, tilted } from "../parts.js";

export const settings = { floor: "#211d42", cell: "#f4effc", picked: "#c5e384", ink: "#14122b" };
const s = settings;

export const pieces = {
  icon: icon(() => {
    const result = group(base(s.floor));
    for (const [n, x, y] of [[1, -0.58, 0.58], [2, 0.58, 0.58], [3, -0.58, -0.58], [4, 0.58, -0.58]]) {
      result.add(box(1.04, 1.04, 0.22, n === 1 || n === 4 ? s.picked : s.cell, x, y, 0, 0.1), place(digit(n, 1.3, 0, 0, 0, s.ink), x, y, 0.3));
    }
    return tilted(result);
  }),
};
