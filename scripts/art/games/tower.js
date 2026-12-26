import { arc, ball, box, group, lift, mesh, place, plate, polygon, stroke } from "../kit.js";
import { cross, disc, icon, inCell, overCell, star } from "../parts.js";

const circle = (r) => arc(0, 0, r, 0, 354, 59);
const flat = (points, holes) => (color) => plate(polygon(points, holes), 0.06, color, 0.02);

export const settings = {
  floor: "#211d42", rim: "#65539f", ink: "#3a2c63", hidden: "#f4effc", place: "#ffc54a", color: "#f4effc",
  // Every colour also has its own mark, for the player who turns on color patterns (plain-N is the peg without it).
  pegs: [
    // A plus: the cross of the other games, turned an eighth.
    ["#f0616d", (ink) => { const mark = cross(0.14, 0.045, ink); mark.rotation.z = Math.PI / 4; return mark; }],
    ["#ffc54a", flat(star(0.24, 0.12))],
    ["#8fe0c2", flat([[0, 0.2], [-0.2, -0.14], [0.2, -0.14]])],
    ["#9ccbff", (ink) => stroke([[-0.17, 0], [0.17, 0]], 0.05, ink)],
    ["#c9a7ff", flat([[0, 0.23], [-0.18, 0], [0, -0.23], [0.18, 0]])],
  ],
};
const s = settings;

export const pieces = {
  icon: icon(() => {
    const result = group();
    const cube = (color, x, y) => result.add(mesh(box(1.5, 0.84, 1.5, color, 0, 0, 0, 0.16).geometry, color, x, y, 0));
    [s.pegs[4], s.pegs[2], s.pegs[1]].forEach(([color, mark], i) => {
      const x = i % 2 ? 0.08 : -0.06;
      const sign = mark(s.ink);
      sign.scale.setScalar(1.35);
      cube(color, x, i * 0.86);
      result.add(place(sign, x, i * 0.86, 0.74));
    });
    cube(s.hidden, 0.02, 2.58);
    result.add(place(stroke([...arc(0, 0.12, 0.16, 170, -60, 20), [0, -0.1]], 0.055, s.ink), 0.02, 2.62, 0.76), ball(0.065, s.ink, 0.02, 2.36, 0.77));
    result.rotation.set(0.3, -0.45, 0);
    return group(result);
  }),
  slot: { make: () => group(plate(polygon(circle(0.42)), 0.03, s.floor, 0.01), plate(polygon(circle(0.42), [circle(0.35)]), 0.08, s.rim, 0.02)) },
  "pin-place": overCell(() => disc(0.4, 0.3, s.place), { size: 64 }),
  "pin-color": overCell(() => plate(polygon(circle(0.4), [circle(0.2)]), 0.25, s.color, 0.06), { size: 64 }),
  ...Object.fromEntries(
    s.pegs.map(([color, mark], i) => [`peg-${i + 1}`, inCell(() => group(disc(0.42, 0.24, color), place(mark(s.ink), 0, -lift(0.24) / 2, 0.22)))]),
  ),
  ...Object.fromEntries(s.pegs.map(([color], i) => [`plain-${i + 1}`, inCell(() => group(disc(0.42, 0.24, color)))])),
};
