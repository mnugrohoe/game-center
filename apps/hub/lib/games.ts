import type { Level } from "@game-center/puzzle-core/game";
import { GameMetadata } from "@game-center/ui/types";
import { meta as shikakuMeta } from "@game-center/shikaku/meta";
import { shikakuLevels } from "@game-center/shikaku/levels";
import { meta as trioMeta } from "@game-center/trio/meta";
import { trioLevels } from "@game-center/trio/levels";
import { meta as kingsMeta } from "@game-center/kings/meta";
import { kingsLevels } from "@game-center/kings/levels";
import { meta as orbitMeta } from "@game-center/orbit/meta";
import { orbitLevels } from "@game-center/orbit/levels";
import { meta as towerMeta } from "@game-center/tower/meta";
import { towerLevels } from "@game-center/tower/levels";
import { meta as trailMeta } from "@game-center/trail/meta";

export interface HubGame {
  meta: GameMetadata;
  /** Background class with the game's accent colour. */
  accent: string;
  /** Only games on the shared engine have levels. */
  levels?: readonly Level<unknown>[];
}

export const games: HubGame[] = [
  { meta: orbitMeta, accent: "bg-game-orbit", levels: orbitLevels },
  { meta: kingsMeta, accent: "bg-game-kings", levels: kingsLevels },
  { meta: shikakuMeta, accent: "bg-game-shikaku", levels: shikakuLevels },
  { meta: trioMeta, accent: "bg-game-trio", levels: trioLevels },
  { meta: trailMeta, accent: "bg-game-trail" },
  { meta: towerMeta, accent: "bg-game-tower", levels: towerLevels },
];
