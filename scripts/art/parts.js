// Shapes that more than one game can use. A part never picks a colour: the game passes it in.
import * as T from "three";
import { arc, ball, box, group, lift, material, mesh, place, plate, polygon, roundedRect, stroke } from "./kit.js";

/** A game icon or a reward: tilted, cropped to the object. */
export const icon = (make) => ({ view: "icon", make });
/** A piece inside a cell, with its shadow; the padding is kept by itself. */
export const inCell = (make, options) => ({ shadow: true, inCell: true, make, ...options });
/** Something that may reach the sides of its cell: a line, a wall, a sign between two cells. */
export const overCell = (make, options) => ({ shadow: true, make, ...options });
export const tilted = (object) => (object.rotation.set(-0.42, 0.42, 0.06), object);

/** One cell of a board, moved down so that its lower edge fits. Also stretches to any size as a frame. */
export const block = (color, { height = 0.2, corner = 0.09 } = {}) => ({
  make: () => box(0.92, 0.95 - lift(height), height, color, 0, -lift(height) / 2, 0, corner),
});

/** The frame around a board; stretches to any size. */
export const tray = ({ floor, rim }) => ({
  span: 2,
  make: () => {
    const outer = roundedRect(1.94, 1.88, 0.3);
    const edge = plate(polygon(outer, [roundedRect(1.68, 1.62, 0.18)]), 0.2, rim, 0.05);
    return place(group(plate(polygon(outer), 0.06, floor, 0.02), edge), 0, -lift(0.2) / 2, 0);
  },
});

/** The base of a game icon. */
export const base = (color) => box(2.6, 2.6, 0.35, color, 0, 0, -0.35, 0.2);

export function disc(r, h, color) {
  return place(plate(polygon(arc(0, 0, r, 0, 354, 59)), h, color, 0.05), 0, -lift(h) / 2, 0);
}

export const cross = (size, r, color) =>
  group(stroke([[-size, -size], [size, size]], r, color), stroke([[-size, size], [size, -size]], r, color));

const SIDES = { n: [0, 1], e: [1, 0], s: [0, -1], w: [-1, 0] };
/**
 * A line through a cell, from one side to another or to the middle. It runs on past the cell, so neighbours join
 * without a seam. Every direction is its own image, because a turned image would turn the light as well.
 */
export function path(from, to, { r, color }) {
  const [a, b] = [SIDES[from], to ? SIDES[to] : [0, 0]];
  const far = (side) => side.map((v) => v * 1.4);
  let points = [far(a), to ? far(b) : [0, 0]];
  if (to && a[0] * b[0] + a[1] * b[1] === 0) {
    const turn = 0.28;
    const bend = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      return [0, 1].map((k) => a[k] * turn * (1 - t) ** 2 + b[k] * turn * t ** 2);
    });
    points = [far(a), ...bend, far(b)];
  }
  const z = r * 0.8;
  return place(stroke(points, r, color, 0.8), 0, -lift(z), z);
}
export const PATHS = ["ns", "ew", "ne", "nw", "se", "sw", "n", "e", "s", "w"];

const DIGITS = {
  1: [[[-0.13, 0.2], [0.04, 0.33], [0.04, -0.33]]],
  2: [[...arc(0, 0.14, 0.19, 165, -35), [-0.19, -0.33], [0.2, -0.33]]],
  3: [[...arc(-0.01, 0.16, 0.17, 150, -80)], [...arc(-0.01, -0.15, 0.19, 85, -150)]],
  4: [[[0.08, -0.33], [0.08, 0.33], [-0.21, -0.1], [0.22, -0.1]]],
};
export const digit = (n, scale, x, y, z, color) => {
  const result = group(...DIGITS[n].map((points) => stroke(points, 0.062, color, 0.6)));
  result.scale.setScalar(scale);
  return place(result, x, y, z);
};

export function star(outer = 0.42, inner = 0.23) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? inner : outer;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
}

export function sun(color, scale = 1) {
  const result = group(ball(0.2, color));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const at = (r) => [Math.cos(a) * r, Math.sin(a) * r];
    result.add(stroke([at(0.3), at(0.37)], 0.042, color));
  }
  result.scale.setScalar(scale);
  return result;
}

/** A circle minus a smaller circle to its upper right. */
export function crescent(outer = 0.37, inner = 0.27, away = 0.2) {
  const along = (away ** 2 + outer ** 2 - inner ** 2) / (2 * away);
  const across = Math.sqrt(outer ** 2 - along ** 2);
  const degrees = (y, x) => (Math.atan2(y, x) * 180) / Math.PI;
  const [a, b] = [degrees(across, along), degrees(across, along - away)];
  const [x, y] = [away * Math.SQRT1_2, away * Math.SQRT1_2];
  return polygon([...arc(0, 0, outer, 49 + a, 401 - a, 60), ...arc(x, y, inner, 397 - b, 53 + b, 50)]);
}

export function crown({ body, jewel, tip, cushion }) {
  const [spikes, steps] = [5, 200];
  const positions = [];
  const index = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    const h = 0.42 + 0.72 * Math.abs(1 - 2 * (((i / steps) * spikes) % 1)) ** 1.15;
    const r = 1 + 0.2 * h;
    for (const [q, y] of [[1, 0], [r, h], [r - 0.11, h], [0.89, 0]]) positions.push(Math.cos(a) * q, y, Math.sin(a) * q);
  }
  for (let i = 0; i < steps * 4; i += 4)
    for (let k = 0; k < 4; k++) {
      const [a, b] = [i + k, i + ((k + 1) % 4)];
      index.push(a, b, a + 4, b, b + 4, a + 4);
    }
  const wall = new T.BufferGeometry();
  wall.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  wall.setIndex(index);
  const flat = wall.toNonIndexed();
  flat.computeVertexNormals();
  const metal = material(body, { side: T.DoubleSide });
  const band = mesh(new T.TorusGeometry(1, 0.12, 24, 100), metal);
  band.rotation.x = Math.PI / 2;
  const result = group(mesh(flat, metal), band, mesh(new T.CylinderGeometry(0.92, 0.9, 0.42, 64), cushion, 0, 0.12));
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * 2 * Math.PI;
    const b = a + Math.PI / spikes;
    result.add(ball(0.16, tip, Math.cos(a) * 1.21, 1.26, Math.sin(a) * 1.21));
    result.add(ball(0.11, jewel, Math.cos(b) * 1.07, 0.21, Math.sin(b) * 1.07));
  }
  result.rotation.set(0.42, Math.PI / 2 + 0.32, 0);
  return group(result);
}

/** The outline moved inwards by `d`. The points run counter-clockwise. */
function inset(points, d) {
  const count = points.length;
  return points.map(([x, y], i) => {
    const normal = ([ax, ay], [bx, by]) => {
      const length = Math.hypot(bx - ax, by - ay) || 1;
      return [-(by - ay) / length, (bx - ax) / length];
    };
    const a = normal(points[(i + count - 1) % count], [x, y]);
    const b = normal([x, y], points[(i + 1) % count]);
    const scale = d / Math.max(1 + a[0] * b[0] + a[1] * b[1], 0.35);
    return [x + (a[0] + b[0]) * scale, y + (a[1] + b[1]) * scale];
  });
}

/** Where the vertical line at `x` is inside the outline. */
function inside(points, x) {
  const hits = points.flatMap(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length];
    return ax <= x !== bx <= x ? [ay + ((x - ax) / (bx - ax)) * (by - ay)] : [];
  }).sort((a, b) => a - b);
  return hits.flatMap((y, i) => (i % 2 ? [] : [[y, hits[i + 1]]]));
}

/** An outline that is solid, striped, or open. */
export function symbol(points, texture, ink) {
  if (texture === "solid") return plate(polygon(points), 0.12, ink, 0.035);
  const inner = inset(points, 0.075);
  const result = group(plate(polygon(points, [inner]), 0.12, ink, 0.02));
  if (texture === "striped")
    for (let x = -0.36; x <= 0.361; x += 0.12)
      for (const [from, to] of inside(inner, x))
        if (to - from > 0.02) result.add(box(0.05, to - from + 0.06, 0.07, ink, x, (from + to) / 2, 0, 0.02));
  return result;
}
