# Rules for the AI assistant

## Language
- Code, documents, and skills are in English. Chat with the owner in casual Indonesian.

## Start of a session
- Read `docs/ARCHITECTURE.md` before changing anything. Ask about decisions that have not been made; do not guess.
- A planning request or a question does not change code.
- Check the latest documentation before using an API you are not sure of.

## Data and security
- Secrets live only in server environment variables. Never in git, in logs, or with a `NEXT_PUBLIC_` prefix.

## Code
- One package per game. Games never import each other. Business rules are pure functions and are tested.
- Tailwind: use named utilities, avoid `-[...]` values when a name exists; merge classes with `cn()`.

## Git and release
- Work on the working branch. Do not merge or push to production unless asked.
- Versions follow SemVer; every release has a `CHANGELOG.md` entry.

## Project specific
- Stack: pnpm workspace, Next.js 16, React 19, TypeScript 7, Tailwind CSS 4, Vitest, lucide icons.
- Working / production branch: `claude` / `master`.
- Check commands: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
- Data that must not break: level numbers. The same level must generate the same puzzle.
