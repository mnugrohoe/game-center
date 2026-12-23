// The page `pnpm art` writes: every piece, and a small board per game that shows how the pieces fit together.
const CELL = 48;
const at = (x, y, w = 1, h = 1) => `position:absolute;box-sizing:border-box;left:${x * CELL}px;top:${y * CELL}px;width:${w * CELL}px;height:${h * CELL}px;`;

/** Stretches a block or tray: corners keep their size, the middle grows. */
export const frame = (url, slice, width) => `border:${width}px solid transparent;border-image:url(${url}) ${slice}% fill / ${width}px;`;

function samples(files) {
  const board = (game, w, h, draw) => {
    const art = files[game];
    const put = (name, x, y, scale = 1) => `<img src="${art[name]}" style="${at(x + (1 - scale) / 2, y + (1 - scale) / 2, scale, scale)}">`;
    const block = (name, x, y, bw = 1, bh = 1) => `<div style="${at(x, y, bw, bh)}${frame(art[name], 25, CELL / 4)}"></div>`;
    const text = (value, x, y, bw = 1, bh = 1) => `<b style="${at(x, y, bw, bh)}display:grid;place-items:center;color:#14122b">${value}</b>`;
    const cells = (make) => Array.from({ length: w * h }, (_, i) => make(i % w, Math.floor(i / w))).join("");
    const around = art.tray ? `padding:12px;${frame(art.tray, 25, 24).replace("border:24px", "border:0")}` : "";
    return `<div style="${around}"><div style="position:relative;width:${w * CELL}px;height:${h * CELL}px">${draw({ put, block, text, cells })}</div></div>`;
  };
  const make = {
    mambo: () => board("mambo", 4, 4, ({ put, cells }) => {
      const grid = ["0201", "0220", "1012", "2110"];
      return cells((x, y) => put((x + y) % 3 ? "open" : "fixed", x, y) + ["", put("sun", x, y), put("moon", x, y)][grid[y][x]])
        + put("link-equal", 0.5, 1, 0.42) + put("link-cross", 2, 2.5, 0.42);
    }),
    kings: () => board("kings", 5, 5, ({ put, cells }) => {
      const regions = ["11223", "11223", "14433", "54433", "55553"];
      const kings = ["1,0", "3,1", "0,2", "2,3", "4,4"];
      return cells((x, y) => put(`region-${regions[y][x]}`, x, y) + (kings.includes(`${x},${y}`) ? put("king", x, y) : (x + y) % 3 ? "" : put("mark", x, y)));
    }),
    shikaku: () => board("shikaku", 5, 4, ({ put, block, text, cells }) =>
      cells((x, y) => put("open", x, y))
      + [[1, 0, 0, 2, 2], [2, 2, 0, 3, 1], [3, 2, 1, 1, 3], [4, 0, 2, 2, 1]].map(([n, x, y, w, h]) => block(`block-${n}`, x, y, w, h) + text(w * h, x, y, w, h)).join("")),
    sets: () => board("sets", 6, 4, ({ put, block }) =>
      [[0, 0, "diamond-orange-solid", 1], [3, 0, "love-purple-striped", 2], [0, 2, "hourglass-green-outline", 3], [3, 2, "love-orange-solid", 3]].map(([x, y, name, count]) =>
        block("card", x, y, 3, 2) + Array.from({ length: count }, (_, i) => put(name, x + 1 + (i - (count - 1) / 2) * 0.85, y + 0.5, 0.9)).join("")).join("")),
    arukone: () => board("arukone", 4, 4, ({ put, text, cells }) => {
      const line = ["e", "ew", "ew", "sw", "se", "ew", "ew", "nw", "ns", "", "", "", "n", "", "", ""];
      const beads = { "0,0": 1, "2,1": 2, "0,3": 3, "3,3": 4 };
      return cells((x, y) => put("open", x, y)) + cells((x, y) => (line[y * 4 + x] ? put(`path-${line[y * 4 + x]}`, x, y) : ""))
        + cells((x, y) => (beads[`${x},${y}`] ? put("bead", x, y) + text(beads[`${x},${y}`], x, y) : "")) + put("wall-h", 1, 1.5) + put("wall-v", 2.5, 2);
    }),
    tower: () => board("tower", 6, 3, ({ put, cells }) => {
      const rows = ["1234", "5121", "31"];
      const pins = [["place", "color"], ["place", "place", "color"], []];
      return cells((x, y) => (x > 3 ? "" : put("slot", x, y) + (rows[y][x] ? put(`peg-${rows[y][x]}`, x, y) : "")))
        + pins.flatMap((row, y) => row.map((name, i) => put(`pin-${name}`, 4.1 + (i % 2) * 0.4, y - 0.2 + Math.floor(i / 2) * 0.4, 0.36))).join("");
    }),
  };
  return Object.fromEntries(Object.keys(files).map((game) => [game, make[game]?.() ?? ""]));
}

export function preview(files) {
  const boards = samples(files);
  const row = ([game, art]) => `<section><h2>${game}</h2><div>${art.icon ? `<img src="${art.icon}" width="128" height="128">` : ""}${boards[game]}
    <p>${Object.entries(art).filter(([name]) => name !== "icon").map(([name, url]) => `<img src="${url}" title="${name}" width="44" height="44">`).join("")}</p></div></section>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Art preview</title>
<style>body{margin:0;padding:16px;background:linear-gradient(#14122b,#3a2c63);color:#f4effc;font:16px system-ui}h2{margin:16px 0 8px}
section>div{display:flex;flex-wrap:wrap;align-items:center;gap:24px}p{display:flex;flex-wrap:wrap;gap:4px;max-width:480px;margin:0}</style>
${Object.entries(files).map(row).join("\n")}</html>\n`;
}
