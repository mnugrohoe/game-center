// The standard: one material, one light, two cameras. Reasons in docs/DESIGN.md, "Art".
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const CANVAS = 1024;
/** Board pieces are seen slightly from below, so their lower edge shows like the edge of a button. */
const TILT = (18 * Math.PI) / 180;
/** Free space between a piece and each side of its cell, as part of the cell. */
const PADDING = 0.14;
/** How far a point at height z moves up in a board image. */
export const lift = (z) => z * Math.tan(TILT);

const gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.setSize(CANVAS, CANVAS);
gl.toneMapping = T.NoToneMapping;
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFShadowMap;
// Set by `calibrate`: light on a white top, and the shine that is added to every colour.
let exposure = 1;
let shine = [0, 0, 0];

export const material = (hex, options = {}) =>
  new T.MeshPhysicalMaterial({ color: withoutShine(hex), roughness: 0.27, specularIntensity: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.15, ...options });

function withoutShine(hex) {
  const color = new T.Color(hex);
  return color.setRGB(...color.toArray().map((v, i) => Math.max(v - shine[i], 0)));
}

export function mesh(geometry, color, x = 0, y = 0, z = 0) {
  const result = new T.Mesh(geometry, typeof color === "string" ? material(color) : color);
  result.position.set(x, y, z);
  result.castShadow = result.receiveShadow = true;
  return result;
}

export const group = (...children) => new T.Group().add(...children);
export const place = (object, x, y, z) => (object.position.set(x, y, z), object);

/** A box whose back lies on `z`. */
export const box = (w, h, d, color, x = 0, y = 0, z = 0, r = 0.12) =>
  mesh(new RoundedBoxGeometry(w, h, d, 6, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), color, x, y, z + d / 2);

export const ball = (r, color, x = 0, y = 0, z = 0) => mesh(new T.SphereGeometry(r, 48, 32), color, x, y, z);

/** A flat shape with soft edges; its back lies on z = 0. */
export function plate(shape, depth, color, bevel = 0.04) {
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: Math.max(depth - 2 * bevel, 0.001), bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel,
    bevelThickness: bevel, bevelSegments: 6, curveSegments: 40,
  });
  return mesh(geometry.translate(0, 0, bevel), color);
}

/** A round stroke through points: the lines, crosses, and digits. `flat` presses it down. */
export function stroke(points, r, color, flat = 1) {
  const result = new T.Group();
  const up = new T.Vector3(0, 1, 0);
  points.slice(1).forEach((to, i) => {
    const a = new T.Vector3(...points[i], 0);
    const b = new T.Vector3(...to, 0);
    const part = mesh(new T.CapsuleGeometry(r, a.distanceTo(b), 12, 32), color);
    part.position.copy(a).lerp(b, 0.5);
    part.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
    result.add(part);
  });
  result.scale.z = flat;
  return result;
}

export const arc = (x, y, r, from, to, steps = 24) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });

export function polygon(points, holes = []) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  shape.holes = holes.map((hole) => new T.Path(hole.map(([x, y]) => new T.Vector2(x, y))));
  return shape;
}

export function roundedRect(w, h, r) {
  const [x, y] = [w / 2 - r, h / 2 - r];
  return [...arc(x, y, r, 0, 90), ...arc(-x, y, r, 90, 180), ...arc(-x, -y, r, 180, 270), ...arc(x, -y, r, 270, 360)];
}

function makeScene(object, shadow) {
  const scene = new T.Scene();
  scene.add(new T.AmbientLight("#ffffff", 1.6 * exposure));
  scene.add(object);
  const key = new T.DirectionalLight("#ffffff", 2 * exposure);
  key.position.set(-2.5, 5, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
  scene.add(key);
  if (shadow) {
    const ground = new T.Mesh(new T.PlaneGeometry(20, 20), new T.ShadowMaterial({ color: "#0b0a1c", opacity: 0.45 }));
    ground.receiveShadow = true;
    scene.add(ground);
  }
  return scene;
}

/** `span` is how many cells the image is wide. */
function boardCamera(span) {
  const camera = new T.OrthographicCamera(-span / 2, span / 2, (span / 2) * Math.cos(TILT), (-span / 2) * Math.cos(TILT), 0.1, 50);
  camera.position.set(0, -20 * Math.sin(TILT), 20 * Math.cos(TILT));
  camera.lookAt(0, 0, 0);
  return camera;
}

const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** The colour a flat top gets in an image. */
function topColour(hex) {
  gl.render(makeScene(box(1, 1, 0.2, hex), false), boardCamera(1));
  const canvas = Object.assign(document.createElement("canvas"), { width: 1, height: 1 });
  const context = canvas.getContext("2d");
  context.drawImage(gl.domElement, CANVAS / 2, CANVAS / 2, 1, 1, 0, 0, 1, 1);
  return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}

/** Sets the light so that a flat top has the colour it was given. Returns what is left of the difference (0 to 255). */
export function calibrate() {
  const linear = (hex) => topColour(hex).map((v) => toLinear(v / 255));
  for (let i = 0; i < 4; i++) {
    const [black, grey] = [linear("#000000"), linear("#808080")];
    exposure *= toLinear(128 / 255) / (grey[1] - black[1]);
  }
  shine = linear("#000000");
  return Object.fromEntries(
    ["#ffc54a", "#9ccbff", "#f7a8c4", "#8fe0c2", "#3a2c63"].map((hex) => {
      const wanted = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return [hex, Math.max(...topColour(hex).map((v, i) => Math.abs(v - wanted[i])))];
    }),
  );
}

function crop(size) {
  const source = Object.assign(document.createElement("canvas"), { width: CANVAS, height: CANVAS });
  const context = source.getContext("2d", { willReadFrequently: true });
  context.drawImage(gl.domElement, 0, 0);
  const { data } = context.getImageData(0, 0, CANVAS, CANVAS);
  let [left, top, right, bottom] = [CANVAS, CANVAS, 0, 0];
  for (let i = 0; i < CANVAS * CANVAS; i++) {
    if (data[i * 4 + 3] < 8) continue;
    const [x, y] = [i % CANVAS, Math.floor(i / CANVAS)];
    [left, right, top, bottom] = [Math.min(left, x), Math.max(right, x), Math.min(top, y), Math.max(bottom, y)];
  }
  const [w, h] = [right - left + 1, bottom - top + 1];
  const scale = (size - 8) / Math.max(w, h);
  return [source, left, top, w, h, (size - w * scale) / 2, (size - h * scale) / 2, w * scale, h * scale];
}

/** Centres a piece as the board camera sees it, and makes it smaller when it would come too close to the sides. */
function fitInCell(object) {
  object.updateMatrixWorld(true);
  const seen = new T.Box2();
  const point = new T.Vector3();
  object.traverse(({ geometry, matrixWorld }) => {
    const corners = geometry?.attributes.position;
    for (let i = 0; i < (corners?.count ?? 0); i++) {
      point.fromBufferAttribute(corners, i).applyMatrix4(matrixWorld);
      seen.expandByPoint(new T.Vector2(point.x, point.y + lift(point.z)));
    }
  });
  const size = seen.getSize(new T.Vector2());
  const centre = seen.getCenter(new T.Vector2());
  const result = group(object);
  object.position.x -= centre.x;
  object.position.y -= centre.y;
  result.scale.setScalar(Math.min(1, (1 - 2 * PADDING) / Math.max(size.x, size.y)));
  return result;
}

/**
 * view "board": seen from above, one image per cell. `inCell`: a piece that lies inside the cell and keeps the padding.
 * view "icon": tilted, cropped to the object.
 */
export function render({ make, inCell = false, view = "board", span = 1, shadow = false, size = view === "icon" ? 256 : 192 }) {
  const object = inCell ? fitInCell(make()) : make();
  let camera = boardCamera(span);
  if (view === "icon") {
    object.position.sub(new T.Box3().setFromObject(object).getCenter(new T.Vector3()));
    camera = new T.PerspectiveCamera(24, 1, 0.1, 50);
    camera.position.z = 10.5;
  }
  gl.render(makeScene(object, shadow), camera);
  const target = Object.assign(document.createElement("canvas"), { width: size, height: size });
  const context = target.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(...(view === "icon" ? crop(size) : [gl.domElement, 0, 0, size, size]));
  return target.toDataURL("image/webp", 0.88);
}
