// Workspace monitor: prints one line per package and fails when the structure rules are broken.
// Node only, no dependencies, so it runs before `pnpm install`.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const json = (path) => JSON.parse(read(path));
const dirs = (path) =>
  readdirSync(join(root, path), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, path, entry.name, "package.json")))
    .map((entry) => `${path}/${entry.name}`);

function sources(path) {
  return readdirSync(join(root, path)).flatMap((name) => {
    if (name === "node_modules" || name === ".next") return [];
    const child = `${path}/${name}`;
    if (statSync(join(root, child)).isDirectory()) return sources(child);
    return /\.(ts|tsx)$/.test(name) && !name.endsWith(".d.ts") ? [child] : [];
  });
}

const IMPORT = /(?:\bfrom\s+|\bimport\s*\(\s*|^import\s+)["']([^"'\n]+)["']/gm;
const problems = [];
const games = dirs("games");
const packages = [...dirs("apps"), ...games, ...dirs("packages")];
const rows = [];

for (const dir of packages) {
  const pkg = json(`${dir}/package.json`);
  const files = sources(dir);
  const declared = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  const isGame = games.includes(dir);

  for (const file of files) {
    for (const [, spec] of read(file).matchAll(IMPORT)) {
      if (spec.startsWith(".")) {
        const target = relative(join(root, dir), resolve(join(root, dirname(file)), spec));
        if (target === ".." || target.startsWith(`..${sep}`)) problems.push(`${file}: "${spec}" leaves ${dir}`);
      } else if (spec.startsWith("@game-center/")) {
        const name = spec.split("/").slice(0, 2).join("/");
        if (name !== pkg.name && !declared.includes(name)) problems.push(`${file}: ${name} is not declared in ${dir}/package.json`);
        const shared = ["@game-center/ui", "@game-center/puzzle-core"].includes(name);
        // Progress, coins, and tools belong to the player screens. The sandbox has its own entry, `@game-center/ui/sandbox`,
        // which plays boards without reading or writing them.
        if (spec === "@game-center/ui/game" && !/\/(play|components\/PlayBoard)\.tsx$/.test(file) && file !== "apps/hub/app/Home.tsx")
          problems.push(`${file}: only the player screens may import ${spec}`);
        if (file.startsWith("apps/hub/app/sandbox/") && spec.endsWith("/play")) problems.push(`${file}: the sandbox may not import ${spec}`);
        if (isGame && !shared) problems.push(`${file}: a game may not import ${name}`);
        if (dir.startsWith("packages/") && name !== pkg.name && !shared) problems.push(`${file}: a shared package may not import ${name}`);
      }
    }
  }

  const tests = files.filter((file) => /\.test\.tsx?$/.test(file)).length;
  rows.push({ package: pkg.name, path: dir, version: pkg.version, files: files.length - tests, tests });
}

// Every game is complete and registered in the hub. Folder name = package name = meta id = route.
const hub = json("apps/hub/package.json");
const registry = read("apps/hub/lib/games.ts");
for (const dir of games) {
  const id = dir.split("/")[1];
  const name = `@game-center/${id}`;
  // A draft has a sandbox and no screen: it is not a game players can open yet.
  const draft = !existsSync(join(root, `${dir}/src/screen.tsx`)) && existsSync(join(root, `${dir}/src/sandbox.tsx`));
  const required = [
    `${dir}/src/index.ts`,
    `${dir}/src/meta.ts`,
    ...(draft
      ? [`apps/hub/app/sandbox/${id}/page.tsx`]
      : [`${dir}/src/screen.tsx`, `apps/hub/app/games/${id}/page.tsx`, `apps/hub/app/games/${id}/layout.tsx`]),
  ];
  for (const file of required) if (!existsSync(join(root, file))) problems.push(`${id}: missing ${file}`);
  if (json(`${dir}/package.json`).name !== name) problems.push(`${id}: package name must be ${name}`);
  if (existsSync(join(root, `${dir}/src/meta.ts`)) && !read(`${dir}/src/meta.ts`).includes(`id: "${id}"`))
    problems.push(`${id}: meta.id must be "${id}"`);
  if (!hub.dependencies?.[name]) problems.push(`${id}: not in apps/hub/package.json`);
  if (!registry.includes(`"${name}/meta"`)) problems.push(`${id}: not listed in apps/hub/lib/games.ts`);
}

console.table(rows);
if (problems.length) {
  console.error(`${problems.length} structure problem(s):\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`Structure OK: ${games.length} games, ${packages.length} packages.`);
