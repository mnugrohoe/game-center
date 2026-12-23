import Link from "next/link";
import { games as hubGames } from "@/lib/games";

const TOOLS = [
  { href: "/sandbox/game-data", name: "Generator data" },
  { href: "/sandbox/grid", name: "Grid" },
  { href: "/sandbox/logo", name: "Logos" },
];

export default function SandboxPage() {
  // Games on the engine have their old screen here; the others still have it on their own page.
  const games = hubGames.map(({ meta: { id, name }, levels }) => ({ href: levels ? `/sandbox/${id}` : `/games/${id}`, name }));
  return (
    <main className="play-screen min-h-dvh bg-night p-6">
      <div className="mx-auto flex max-w-md flex-col gap-6">
        <h1 className="font-title text-2xl font-semibold">Sandbox</h1>
        <p className="text-sm text-haze">Generators and solvers. Player progress stays untouched.</p>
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
