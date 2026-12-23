import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Package boundaries: a game may use the two shared packages and nothing else of ours.
const forbid = (regex, message) => ({
  "no-restricted-imports": ["error", { patterns: [{ regex, message }] }],
});

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { settings: { next: { rootDir: "apps/hub/" } } },
  {
    // every element made in a loop needs a key, fragments included
    rules: {
      "react/jsx-key": ["error", { checkFragmentShorthand: true, checkKeyMustBeforeSpread: true, warnOnDuplicates: true }],
    },
  },
  {
    files: ["games/**/*.{ts,tsx}"],
    rules: forbid(
      "^(@/|@game-center/(?!(ui|puzzle-core)($|/)))",
      "A game only imports its own files (relative), @game-center/ui and @game-center/puzzle-core.",
    ),
  },
  {
    files: ["packages/ui/**/*.{ts,tsx}"],
    rules: forbid("^(@/|@game-center/(?!puzzle-core($|/)))", "ui only depends on puzzle-core."),
  },
  {
    files: ["packages/puzzle-core/**/*.ts"],
    rules: forbid("^(@/|@game-center/|react|next)", "puzzle-core is pure: no React, Next or other packages."),
  },
  globalIgnores(["**/.next/**", "**/out/**", "**/build/**", "**/coverage/**", "**/next-env.d.ts"]),
]);
