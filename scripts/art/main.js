// Runs in the browser: renders the asked games and leaves the images on `window.art` for render.mjs.
import { calibrate, render } from "./kit.js";

const drift = calibrate();
const files = {};
for (const game of new URLSearchParams(location.search).get("games").split(",")) {
  const { pieces } = await import(`./games/${game}.js`);
  files[game] = Object.fromEntries(Object.entries(pieces).map(([name, piece]) => [name, render(piece)]));
}
window.art = { drift, files };
