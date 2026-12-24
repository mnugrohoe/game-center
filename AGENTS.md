# Rules for the AI assistant

## Language
- Code, documents, and skills are in English. Chat with the owner in casual Indonesian.

## Start of a session
- Read `docs/PRD.md`, `docs/DESIGN.md`, and `docs/ARCHITECTURE.md` before changing anything. Ask about decisions that have not been made; do not guess.
- A planning request or a question does not change code.
- Check the latest documentation before using an API you are not sure of.

## Data and security
- Secrets live only in server environment variables. Never in git, in logs, or with a `NEXT_PUBLIC_` prefix.
- Do not point a script or tool at production data without the owner's permission.
- Hard delete only after confirmation.

## Code
- One package per game. Games never import each other. Business rules are pure functions and are tested.
- Every standard is written down: a new or changed rule, token, size, or time goes into `docs/DESIGN.md` (how it looks and plays)
  or `docs/ARCHITECTURE.md` (how it is built), or `games/<id>/README.md` when it is about one game, in the same commit. A rule that is only in the code is not a rule.
- UI work: `docs/DESIGN.md` ("Look" and "Art") gives the direction; the antislop skills in `.agents/skills` are the filter.
- Shared code: check `packages/puzzle-core/README.md` and `packages/ui/README.md` before writing a helper.
- Tailwind: use named utilities, avoid `-[...]` values when a name exists; merge classes with `cn()`.

## Git and release
- Work on the working branch. Do not merge or push to production unless asked.
- Deploy a preview of the working branch only when the owner asks; pushing does not deploy it.
- Versions follow SemVer; every release has a `CHANGELOG.md` entry.

## Project specific
- Stack: pnpm workspace, Next.js 16, React 19, TypeScript 7, Tailwind CSS 4, Vitest, lucide icons.
- Working / production branch: `claude` / `master`.
- Check commands: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
- Data that must not break: released levels (`games/*/src/lib/levels.json`: id, order, puzzle) and the save format
  in the browser. In games not yet on the shared engine, the same level number must generate the same puzzle.
- Chapters differ in length: never assume a fixed number of levels per chapter.
