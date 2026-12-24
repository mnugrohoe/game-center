import * as T from "three";
import { box, group, material, place } from "../kit.js";
import { block, icon, symbol } from "../parts.js";

export const settings = { card: "#f4effc", orange: "#e55f06", green: "#07401e", purple: "#864eda" };
const s = settings;

// Counter-clockwise, within one cell.
const SYMBOLS = {
  diamond: [[0, 0.44], [-0.31, 0], [0, -0.44], [0.31, 0]],
  hourglass: [[-0.32, 0.42], [-0.1, 0], [-0.32, -0.42], [0.32, -0.42], [0.1, 0], [0.32, 0.42]],
  love: new T.Shape().moveTo(0, 0.24).bezierCurveTo(-0.16, 0.56, -0.66, 0.34, -0.38, -0.06)
    .bezierCurveTo(-0.28, -0.2, -0.1, -0.32, 0, -0.42).bezierCurveTo(0.1, -0.32, 0.28, -0.2, 0.38, -0.06)
    .bezierCurveTo(0.66, 0.34, 0.16, 0.56, 0, 0.24).getPoints(24).slice(0, -1).map(({ x, y }) => [x, y]),
};

function card(name, ink, x, turn, z) {
  const mark = symbol(SYMBOLS[name], "solid", ink);
  mark.scale.setScalar(1.1);
  const result = group(box(1.42, 1.85, 0.16, s.card, 0, 0, 0, 0.07), place(mark, 0, 0, 0.13));
  result.rotation.z = turn;
  return place(result, x, -Math.abs(x) * 0.16, z);
}

// The color of a symbol is part of the rules, so it is matte: the shine would turn the dark green grey.
function matte(object, ink) {
  const flat = material(ink, { specularIntensity: 0, clearcoat: 0 });
  flat.color.set(ink);
  object.traverse((part) => part.isMesh && (part.material = flat));
  return object;
}

const symbols = {};
for (const [name, points] of Object.entries(SYMBOLS))
  for (const color of ["orange", "green", "purple"])
    for (const texture of ["outline", "striped", "solid"])
      symbols[`${name}-${color}-${texture}`] = { size: 128, inCell: true, make: () => matte(symbol(points, texture, s[color]), s[color]) };

export const pieces = {
  icon: icon(() => {
    const result = group(card("diamond", s.purple, -1.12, 0.24, -0.25), card("hourglass", s.green, 1.12, -0.24, -0.12), card("love", s.orange, 0, 0, 0.15));
    result.rotation.set(-0.25, 0.3, 0.02);
    return result;
  }),
  card: block(s.card, { height: 0.12 }),
  ...symbols,
};
