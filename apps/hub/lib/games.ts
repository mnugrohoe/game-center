import { GameMetadata } from "@game-center/ui/types";
import { meta as shikakuMeta } from "@game-center/shikaku/meta";
import { meta as setsMeta } from "@game-center/sets/meta";
import { meta as kingsMeta } from "@game-center/kings/meta";
import { meta as mamboMeta } from "@game-center/mambo/meta";
import { meta as towerMeta } from "@game-center/tower/meta";
import { meta as arukoneMeta } from "@game-center/arukone/meta";

export const allGames: GameMetadata[] = [
  shikakuMeta,
  setsMeta,
  kingsMeta,
  mamboMeta,
  towerMeta,
  arukoneMeta,
];
