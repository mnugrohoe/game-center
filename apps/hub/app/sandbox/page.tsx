import Link from "next/link";
import { allGames } from "@/lib/games";

/** Games that moved to the shared engine; the others still have these tools on their own page. */
const MOVED = new Set(["mambo"]);

const TOOLS = [
  { href: "/sandbox/game-data", name: "Generator data" },
  { href: "/sandbox/grid", name: "Grid" },
  { href: "/sandbox/logo", name: "Logos" },
];

export default function SandboxPage() {
  const games = allGames.map(({ id, name }) => ({ href: MOVED.has(id) ? `/sandbox/${id}` : `/games/${id}`, name }));
  return (
    <main className="play-screen min-h-dvh bg-night p-6">
      <div className="mx-auto flex max-w-md flex-col gap-6">
        <h1 className="text-2xl font-bold">Sandbox</h1>
        <p className="text-sm text-haze">Generators and solvers. Progress, coins and tools are not touched here.</p>
        {[{ title: "Games", links: games }, { title: "Tools", links: TOOLS }].map(({ title, links }) => (
          <section key={title}>
            <h2 className="mb-2 font-semibold">{title}</h2>
            <ul>
              {links.map(({ href, name }) => (
                <li key={href}>
                  <Link href={href} className="play-focus flex min-h-11 items-center rounded-xl px-3 hover:bg-mist/10">
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
