# Changelog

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
