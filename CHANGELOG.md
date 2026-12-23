# Changelog

## 0.3.0 · 2026-12-23

### Changed
- Dependencies updated: Next.js 16.5, React 19.3, Vitest 5, jsdom 31, TypeScript 7.
  `tsc` is TypeScript 7 (`@typescript/native`); the `typescript` name stays on the 6.0 API
  because `typescript-eslint` does not support 7 yet.
- Icons come from `lucide-react` instead of `react-icons`.
- pnpm is pinned with `packageManager`; Node 22.22.2 or newer is required.
- ESLint enforces the standard `react/jsx-key` rule. ESLint stays on 9 until the React
  plugins of `eslint-config-next` support 10.

### Fixed
- Arukone: the solver returned no path for a puzzle with only clue 1.
- Tests that expected impossible solver results or an old `colorId` shape.

## 0.2.0 · 2026-12-23

### Changed
- The repository is a pnpm workspace: `apps/hub`, one package per game in `games/`,
  `packages/ui`, and `packages/puzzle-core`. Routes are unchanged.
- The `set` game folder is now `sets`, like its route and id.

### Added
- `scripts/check-structure.mjs` (`pnpm check`), package boundary lint rules, and CI.
- `AGENTS.md` and `docs/ARCHITECTURE.md`.

### Fixed
- `Shape.tsx` had a different letter case than its imports, which fails on Linux.
