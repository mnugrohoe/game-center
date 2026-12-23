import { box, group } from "../kit.js";
import { base, block, digit, icon, tilted, tray } from "../parts.js";

export const settings = {
  floor: "#211d42", rim: "#3a2c63", open: "#65539f", ink: "#14122b",
  blocks: ["#7f8cf0", "#8fe0c2", "#ffc54a", "#f7a8c4", "#9ccbff", "#ffa78a", "#c9a7ff"],
};
const s = settings;

export const pieces = {
  icon: icon(() => {
    const parts = [[2, -0.78, 0.4, 0.78, 1.5, 0.95], [4, 0.41, 0.4, 1.5, 1.5, 1.1], [3, 0, -0.81, 2.34, 0.78, 0.8]];
    return tilted(group(base(s.floor), ...parts.flatMap(([n, x, y, w, h, scale], i) => [box(w, h, 0.42, s.blocks[i], x, y), digit(n, scale, x, y, 0.42, s.ink)])));
  }),
  tray: tray(s),
  open: block(s.open, { height: 0.08 }),
  ...Object.fromEntries(s.blocks.map((color, i) => [`block-${i + 1}`, block(color)])),
};
