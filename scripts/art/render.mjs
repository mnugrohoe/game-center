// `pnpm art` renders every game to preview.html. `pnpm art orbit` writes the WebP files of that game into its package.
// Uses three.js in a headless Edge or Chrome, by hand only: the build and the players never load it.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { preview } from "./preview.js";

const root = resolve(import.meta.dirname, "../..");
const served = { "/art/": import.meta.dirname, "/three/": join(root, "node_modules/three") };
const types = { ".html": "text/html", ".js": "text/javascript" };
const MAX_IMAGE = 12 * 1024;
const MAX_GAME = 100 * 1024;
const known = readdirSync(join(import.meta.dirname, "games")).map((file) => file.replace(".js", ""));
const [release] = process.argv.slice(2);
if (release && !known.includes(release)) throw new Error(`Unknown game "${release}". Known: ${known.join(", ")}.`);

const browser = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((path) => path && existsSync(path));
if (!browser) throw new Error("No Edge or Chrome found. Set BROWSER_PATH.");

const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const [prefix, base] = Object.entries(served).find(([key]) => pathname.startsWith(key)) ?? [];
  const file = prefix && resolve(base, pathname.slice(prefix.length));
  if (!file?.startsWith(base + sep) || !existsSync(file)) return response.writeHead(404).end();
  response.setHeader("content-type", types[extname(file)] ?? "text/plain").end(readFileSync(file));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const profile = mkdtempSync(join(tmpdir(), "game-center-art-"));
const child = spawn(browser, ["--headless=new", "--enable-unsafe-swiftshader", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"]);

async function collect() {
  const address = await new Promise((done, fail) => {
    let output = "";
    child.stderr.on("data", (chunk) => {
      output += chunk;
      const match = output.match(/ws:\/\/([^/\s]+)\//);
      if (match) done(match[1]);
    });
    child.on("exit", () => fail(new Error("The browser stopped.")));
  });
  const page = (await (await fetch(`http://${address}/json`)).json()).find(({ type }) => type === "page");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((done) => (socket.onopen = done));
  return new Promise((done, fail) => {
    const timer = setInterval(() => send("Runtime.evaluate", { expression: "window.art", returnByValue: true }), 500);
    const send = (method, params = {}) => socket.send(JSON.stringify({ id: 1, method, params }));
    setTimeout(() => fail(new Error("No images after 2 minutes.")), 120_000).unref();
    socket.onmessage = ({ data }) => {
      const { method, params, result } = JSON.parse(data);
      if (method === "Runtime.exceptionThrown") fail(new Error(params.exceptionDetails.exception?.description ?? "Error in the page."));
      if (!result?.result?.value) return;
      clearInterval(timer);
      done(result.result.value);
    };
    send("Runtime.enable");
    send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/art/page.html?games=${release ?? known}` });
  });
}

function write({ drift, files }) {
  for (const [game, images] of Object.entries(files)) {
    const bytes = Object.entries(images).map(([name, url]) => [name, Buffer.from(url.split(",")[1], "base64")]);
    const total = bytes.reduce((sum, [, file]) => sum + file.length, 0);
    console.log(`${game}: ${bytes.length} pieces, ${(total / 1024).toFixed(0)} KB`);
    const heavy = bytes.filter(([, file]) => file.length > MAX_IMAGE).map(([name]) => name);
    if (heavy.length || total > MAX_GAME) throw new Error(`${game} is too heavy (docs/DESIGN.md, "Art"): ${heavy.join(", ") || "all together"}`);
    if (!release) continue;
    const target = join(root, game === "shared" ? "packages/ui" : `games/${game}`, "src/art");
    mkdirSync(target, { recursive: true });
    for (const [name, file] of bytes) writeFileSync(join(target, `${name}.webp`), file);
  }
  if (!release) {
    writeFileSync(join(import.meta.dirname, "preview.html"), preview(files));
    console.log("Open scripts/art/preview.html");
  }
  console.log("Colour difference of a flat top (0 to 255):", drift);
}

try {
  write(await collect());
} finally {
  child.removeAllListeners("exit");
  const gone = new Promise((done) => child.once("exit", done));
  child.kill();
  await gone;
  server.close();
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
process.exit(0);
