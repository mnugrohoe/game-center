import type { Level } from "@game-center/puzzle-core/game";
import { GameMetadata } from "@game-center/ui/types";
import { meta as shikakuMeta } from "@game-center/shikaku/meta";
import { meta as setsMeta } from "@game-center/sets/meta";
import { setsLevels } from "@game-center/sets/levels";
import { meta as kingsMeta } from "@game-center/kings/meta";
import { kingsLevels } from "@game-center/kings/levels";
import { meta as mamboMeta } from "@game-center/mambo/meta";
import { mamboLevels } from "@game-center/mambo/levels";
import { meta as towerMeta } from "@game-center/tower/meta";
import { towerLevels } from "@game-center/tower/levels";
import { meta as arukoneMeta } from "@game-center/arukone/meta";

export interface HubGame {
  meta: GameMetadata;
  /** Background class with the game's accent colour. */
  accent: string;
  /** Only games on the shared engine have levels. */
  levels?: readonly Level<unknown>[];
}

export const games: HubGame[] = [
  { meta: mamboMeta, accent: "bg-game-mambo", levels: mamboLevels },
  { meta: kingsMeta, accent: "bg-game-kings", levels: kingsLevels },
  { meta: shikakuMeta, accent: "bg-game-shikaku" },
  { meta: setsMeta, accent: "bg-game-sets", levels: setsLevels },
  { meta: arukoneMeta, accent: "bg-game-arukone" },
  { meta: towerMeta, accent: "bg-game-tower", levels: towerLevels },
];
