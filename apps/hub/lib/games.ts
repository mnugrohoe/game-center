import type { Level } from "@game-center/puzzle-core/game";
import type { GameArt, GameMetadata } from "@game-center/ui/types";
import { meta as shikakuMeta } from "@game-center/shikaku/meta";
import { art as shikakuArt } from "@game-center/shikaku/art";
import { shikakuLevels } from "@game-center/shikaku/levels";
import { meta as trioMeta } from "@game-center/trio/meta";
import { art as trioArt } from "@game-center/trio/art";
import { trioLevels } from "@game-center/trio/levels";
import { meta as kingsMeta } from "@game-center/kings/meta";
import { art as kingsArt } from "@game-center/kings/art";
import { kingsLevels } from "@game-center/kings/levels";
import { meta as orbitMeta } from "@game-center/orbit/meta";
import { art as orbitArt } from "@game-center/orbit/art";
import { orbitLevels } from "@game-center/orbit/levels";
import { meta as towerMeta } from "@game-center/tower/meta";
import { art as towerArt } from "@game-center/tower/art";
import { towerLevels } from "@game-center/tower/levels";
import { meta as trailMeta } from "@game-center/trail/meta";
import { art as trailArt } from "@game-center/trail/art";
import { trailLevels } from "@game-center/trail/levels";
import { meta as sudokuMeta } from "@game-center/sudoku/meta";
import { art as sudokuArt } from "@game-center/sudoku/art";
import { sudokuLevels } from "@game-center/sudoku/levels";

import { meta as pipesMeta } from "@game-center/pipes/meta";
import { art as pipesArt } from "@game-center/pipes/art";
import { pipesLevels } from "@game-center/pipes/levels";

import { meta as splashMeta } from "@game-center/splash/meta";

/** Games that are in the sandbox only: no levels and no place on the home page yet. */
export const drafts: GameMetadata[] = [splashMeta];

export interface HubGame {
  meta: GameMetadata;
  art: GameArt;
  levels: readonly Level<unknown>[];
}

export const games: HubGame[] = [
  { meta: orbitMeta, art: orbitArt, levels: orbitLevels },
  { meta: kingsMeta, art: kingsArt, levels: kingsLevels },
  { meta: shikakuMeta, art: shikakuArt, levels: shikakuLevels },
  { meta: trioMeta, art: trioArt, levels: trioLevels },
  { meta: trailMeta, art: trailArt, levels: trailLevels },
  { meta: towerMeta, art: towerArt, levels: towerLevels },
  { meta: sudokuMeta, art: sudokuArt, levels: sudokuLevels },
  { meta: pipesMeta, art: pipesArt, levels: pipesLevels },
];
