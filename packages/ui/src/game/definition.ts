import type { ComponentType, ReactNode } from "react";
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

/** One page of the guide: one rule, one short sentence. */
export interface HowToStep {
  text: string;
  pictures: {
    /** What the picture shows, for a screen reader. */
    alt: string;
    mark?: "right" | "wrong";
    /** Drawn with the game's own board, never a screenshot. At most 14rem wide. */
    show: ReactNode;
  }[];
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
    howTo: HowToStep[];
    /** By Hint.reason. */
    reasons: Record<string, string>;
  }>;
}
