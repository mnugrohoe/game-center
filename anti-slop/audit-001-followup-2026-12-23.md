# Audit 001: follow-up (2026-12-23)

The owner approved packages A and B, the Mambo look for everything, and a win animation:
"is game whole design must be fun and relaxing". The numbers are those of `audit-001-2026-12-23.md`.

| # | Status | What was done |
|---|---|---|
| 1 | fixed | "Look" with dials and reasons in `docs/DESIGN.md` |
| 2, 3, 4, 5, 11, 13 | fixed | One home page with all six games. "Soon" cards, tags, versions, and gradients without a purpose are gone |
| 6 | fixed | Warning on home, the map, and the play screen |
| 7 | fixed | Cursor set once in the base CSS |
| 8 | fixed | `main` on every page, titles for the sandbox pages |
| 10 | fixed | The first seed is chosen in the browser. No error on any route |
| 12 | fixed on player screens | Fredoka and Nunito. The old screens still use their own fonts |
| 14 | fixed on player screens | Game logos on home, a filled grid for Auto-solve. Tier emoji stay on the old screens |
| 15 | fixed | Pop, hop, and sunrise; off with `prefers-reduced-motion` |
| 16 | fixed in the description | Five old screens still show it as an empty value |
| 9, 17, 18 | open | With each game's move to the engine |

Conflict with a rule, kept on purpose: R-29 asks for few colours; home shows one soft colour per game.
Reason: it tells the games apart, and the colours come from one token list.

Checked on a production build in headless Edge at 360, 768, and 1280 px: level 1, bonus 15, and boss 20 played through,
save failure, reduced motion, cheat code, 11 routes measured. Not checked: a real phone, a screen reader.
