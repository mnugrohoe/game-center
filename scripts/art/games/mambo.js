import { box, group, lift, place, plate, stroke } from "../kit.js";
import { base, block, crescent, cross, disc, icon, inCell, overCell, sun, tilted, tray } from "../parts.js";

export const settings = {
  floor: "#211d42", rim: "#3a2c63", open: "#65539f", fixed: "#3a2c63", sun: "#ffc54a", moon: "#9ccbff", link: "#f4effc", ink: "#14122b",
};
const s = settings;

const bar = (y) => stroke([[-0.17, y], [0.17, y]], 0.05, s.ink);
const link = (mark) => group(disc(0.42, 0.16, s.link), place(mark, 0, -0.02, 0.17));

export const pieces = {
  icon: icon(() => {
    const result = group(base(s.floor));
    for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]])
      result.add(box(1.1, 1.1, 0.28, x * y < 0 ? s.fixed : s.open, x * 0.58, y * 0.58, 0));
    return tilted(result.add(place(sun(s.sun, 0.92), 0.58, -0.58, 0.42), place(plate(crescent(0.33, 0.24, 0.18), 0.14, s.moon, 0.04), -0.58, 0.54, 0.28)));
  }),
  tray: tray(s),
  open: block(s.open),
  fixed: block(s.fixed, { height: 0.08 }),
  sun: inCell(() => place(sun(s.sun), 0, -lift(0.16), 0.16)),
  moon: inCell(() => place(plate(crescent(), 0.2, s.moon, 0.04), 0, -lift(0.1), 0.02)),
  "link-equal": overCell(() => link(group(bar(0.1), bar(-0.1)))),
  "link-cross": overCell(() => link(cross(0.15, 0.05, s.ink))),
};
