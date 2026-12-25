import { arc, box, group, place, stroke } from "../kit.js";
import { base, disc, icon, inCell, tilted } from "../parts.js";

export const settings = { floor: "#211d42", open: "#65539f", water: "#6fe0e8" };
const s = settings;

export const pieces = {
  icon: icon(() => {
    const result = group(base(s.floor));
    for (const x of [-0.6, 0.6]) for (const y of [-0.6, 0.6]) result.add(box(1.08, 1.08, 0.12, s.open, x, y, 0, 0.08));
    const bend = [[-0.6, -1.14], [-0.6, 0.2], ...arc(-0.2, 0.2, 0.4, 180, 90, 8), [0.6, 0.6], [0.6, -0.6]];
    result.add(place(stroke(bend, 0.2, s.water), 0, 0, 0.22), place(disc(0.34, 0.24, s.water), 0.6, -0.6, 0.18));
    return tilted(result);
  }),
  drop: inCell(() => disc(0.33, 0.3, s.water)),
};
