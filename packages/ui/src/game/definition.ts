import type { ComponentType } from "react";
import type { GameRules, Level } from "@game-center/puzzle-core/game";
import type { Localized } from "./i18n";

export interface BoardProps<P, B, M> {
  puzzle: P;
  board: B;
  onMove: (move: M) => void;
  /** Places marked by the Check tool, as named by GameRules.placeOf. */
  wrong: ReadonlySet<string>;
  /** The place the last hint filled in. */
  hinted: string | null;
  /** The places that explain the last hint. */
  because: ReadonlySet<string>;
  won: boolean;
}

/** Everything the player screens need from a game. */
export interface PlayableGame<P, B, M> {
  id: string;
  name: string;
  rules: GameRules<P, B, M>;
  levels: readonly Level<P>[];
  Board: ComponentType<BoardProps<P, B, M>>;
  texts: Localized<{
    chapters: string[];
    howTo: string[];
    /** By Hint.reason. */
    reasons: Record<string, string>;
  }>;
}
