import { arc, box, group, mesh, place, plate, polygon, stroke } from "../kit.js";
import { disc, icon, star, tilted } from "../parts.js";

export const settings = {
  gold: "#ffc54a", engraved: "#e09a2b", empty: "#65539f", box: "#ffa78a", lid: "#f0616d", lock: "#c0b5e0", steel: "#9ccbff", hole: "#3a2c63", gem: "#4fd0e6", facet: "#a8ecf6",
};
const s = settings;

const bigStar = (color) => icon(() => tilted(plate(polygon(star(1, 0.56)), 0.42, color, 0.14)));
const block = (w, h, d, color, y = 0) => mesh(box(w, h, d, color).geometry, color, 0, y);

export const pieces = {
  star: bigStar(s.gold),
  "star-empty": bigStar(s.empty),
  coin: icon(() => tilted(group(plate(polygon(arc(0, 0, 1, 0, 356, 89)), 0.3, s.gold, 0.09), place(plate(polygon(star(0.58, 0.31)), 0.12, s.engraved, 0.04), 0, 0, 0.27)))),
  gem: icon(() => tilted(group(
    plate(polygon([[-0.55, 0.8], [0.55, 0.8], [1, 0.25], [0, -0.95], [-1, 0.25]]), 0.3, s.gem, 0.14),
    place(plate(polygon([[-0.32, 0.55], [0.32, 0.55], [0.55, 0.25], [0, -0.38], [-0.55, 0.25]]), 0.12, s.facet, 0.04), 0, 0, 0.3),
  ))),
  gift: icon(() => {
    const loop = (side) => place(stroke(arc(side * 0.3, 0, 0.28, 0, 360), 0.09, s.gold), 0, 1.15, 0);
    const result = group(
      block(1.7, 1.2, 1.7, s.box), block(1.9, 0.42, 1.9, s.lid, 0.72),
      block(0.34, 1.24, 1.74, s.gold), block(0.34, 0.46, 1.94, s.gold, 0.72), loop(-1), loop(1),
    );
    result.rotation.set(0.4, 0.5, 0);
    return group(result);
  }),
  lock: icon(() => {
    const shackle = stroke([[-0.45, 0.4], ...arc(0, 0.95, 0.45, 180, 0), [0.45, 0.4]], 0.13, s.steel);
    return tilted(group(box(1.5, 1.2, 0.5, s.lock, 0, 0, 0, 0.18), place(shackle, 0, 0, 0.25), place(disc(0.2, 0.1, s.hole), 0, 0, 0.47)));
  }),
};
