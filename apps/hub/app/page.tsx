import Link from "next/link";
import { SecretTitle } from "./SecretTitle";

const GAMES = [
  {
    href: "/games/kings",
    title: "Kings",
    icon: "♛",
    description:
      "One king per row, column, and region. Kings never touch.",
    tags: ["Puzzle", "Logic"],
    status: "playable" as const,
  },
  {
    href: "/games/mambo",
    title: "Mambo",
    icon: "☀",
    description:
      "As many suns as moons in every line. Never three in a row.",
    tags: ["Logic", "Casual"],
    status: "playable" as const,
  },
  {
    href: "#",
    title: "Water Sort",
    icon: "🧪",
    description: "Sort the colors into separate bottles.",
    tags: ["Puzzle", "Casual"],
    status: "coming" as const,
  },
  {
    href: "#",
    title: "Connect Pipe",
    icon: "🔧",
    description: "Connect the pipes so water can flow.",
    tags: ["Puzzle", "Logic"],
    status: "coming" as const,
  },
] as const;

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center py-16 px-6 bg-bg">
      {/* Header */}
      <header className="text-center mb-14">
        <div className="flex items-center justify-center gap-4 mb-2">
          <div className="h-px w-20 bg-linear-to-r from-transparent to-gold-500" />
          <SecretTitle className="font-display text-3xl font-bold text-gold-100 tracking-[0.12em]">
            GAME CENTER
          </SecretTitle>
          <div className="h-px w-20 bg-linear-to-l from-transparent to-gold-500" />
        </div>
        <p className="font-ui text-xs tracking-widest text-secondary">
          LOGIC PUZZLES
        </p>
      </header>

      {/* Cards grid */}
      <div className="w-full max-w-3xl grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
        {GAMES.map((g) => (
          <div
            key={g.title}
            className={[
              "panel transition-all duration-200",
              g.status === "playable"
                ? "hover:border-gold-500 hover:-translate-y-0.5 cursor-pointer"
                : "opacity-50 cursor-default",
            ].join(" ")}
          >
            {g.status === "playable" ? (
              <Link href={g.href} className="block no-underline text-inherit">
                <CardInner game={g} />
              </Link>
            ) : (
              <CardInner game={g} />
            )}
          </div>
        ))}
      </div>

      <p className="font-ui text-sm text-secondary mt-16">
        More games coming soon
      </p>
    </div>
  );
}

function CardInner({ game }: { game: (typeof GAMES)[number] }) {
  return (
    <div className="flex flex-col gap-3 h-full">
      <span className="text-3xl leading-none">{game.icon}</span>

      <div>
        <div className="flex items-center gap-2 mb-1">
          <h2 className="font-ui text-base font-semibold text-gold-100 tracking-[0.08em]">
            {game.title}
          </h2>
          {game.status === "coming" && (
            <span className="chip chip-ghost text-xs text-secondary">SOON</span>
          )}
        </div>
        <p className="font-mono text-sm text-secondary leading-relaxed">
          {game.description}
        </p>
      </div>

      <div className="flex gap-1.5 flex-wrap mt-auto">
        {game.tags.map((tag) => (
          <span key={tag} className="chip chip-ghost text-xs text-secondary">
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}
