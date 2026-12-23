import { arc, box, group, lift, place, plate, polygon, stroke } from "../kit.js";
import { base, block, digit, disc, icon, onBoard, path, PATHS, tilted, tray } from "../parts.js";

export const settings = {
  floor: "#211d42", rim: "#3a2c63", open: "#65539f", bead: "#f4effc", ink: "#14122b", wall: "#ffc54a", line: { r: 0.17, color: "#ff5fa2" },
};
const s = settings;

const wall = (points) => onBoard(() => place(stroke(points, 0.07, s.wall), 0, -lift(0.07), 0.07));

export const pieces = {
  icon: icon(() => {
    const [a, b, c] = [-0.8, 0, 0.8];
    const r = 0.26;
    const result = group(base(s.floor));
    for (const x of [a, b, c]) for (const y of [a, b, c]) result.add(box(0.74, 0.74, 0.12, s.open, x, y, 0, 0.06));
    const line = [
      [a, a], ...arc(a + r, c - r, r, 180, 90, 8), ...arc(c - r, c - r, r, 90, 0, 8), ...arc(c - r, b + r, r, 0, -90, 8),
      ...arc(b + r, b - r, r, 90, 180, 8), ...arc(b + r, a + r, r, 180, 270, 8), [c, a],
    ];
    result.add(place(stroke(line, 0.16, s.line.color), 0, 0, 0.26));
    for (const [n, x] of [[1, a], [2, c]])
      result.add(place(plate(polygon(arc(0, 0, 0.36, 0, 354, 59)), 0.4, s.bead, 0.08), x, a, 0.1), digit(n, 0.72, x, a, 0.5, s.ink));
    return tilted(result);
  }),
  tray: tray(s),
  open: block(s.open, { height: 0.08, corner: 0.06 }),
  bead: onBoard(() => disc(0.33, 0.3, s.bead)),
  "wall-h": wall([[-0.42, 0], [0.42, 0]]),
  "wall-v": wall([[0, -0.42], [0, 0.42]]),
  ...Object.fromEntries(PATHS.map((way) => [`path-${way}`, onBoard(() => path(way[0], way[1], s.line))])),
};
