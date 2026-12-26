import Link from "next/link";
import { drafts, games as hubGames } from "@/lib/games";

const TOOLS = [
  { href: "/sandbox/grid", name: "Grid" },
  { href: "/sandbox/logo", name: "Logos" },
  { href: "/sandbox/sudoku/boards", name: "Sudoku boards" },
];

export default function SandboxPage() {
  const games = [...hubGames.map(({ meta }) => meta), ...drafts].map(({ id, name }) => ({ href: `/sandbox/${id}`, name }));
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
