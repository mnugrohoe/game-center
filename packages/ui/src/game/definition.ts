import type { ComponentType, ReactNode } from "react";
import type { GameRules, Level, LevelRules } from "@game-center/puzzle-core/game";
import type { GradeCuts } from "@game-center/puzzle-core/game/grade";
import type { MapLayout } from "./layout";
import type { GameArt } from "../types";
import type { Localized, TryWord } from "./i18n";

export interface BoardProps<P, B, M> {
  puzzle: P;
  board: B;
  /** The extra rules of this level, such as a target. */
  rules: LevelRules;
  onMove: (move: M) => void;
  /** Places marked by the Check tool, as named by GameRules.placeOf. */
  wrong: ReadonlySet<string>;
  /** The place the last hint filled in. */
  hinted: string | null;
  /** The last hint in full, for a game where one step changes several places. */
  hintMove?: M | null;
  /** The places that explain the last hint. */
  because: ReadonlySet<string>;
  won: boolean;
  /** Undo and redo, for a game whose own pad holds them (`ownPad`). */
  history?: { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean };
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
  /** The efforts from which a level is shown as normal, hard, and super hard. */
  grades: GradeCuts;
  Board: ComponentType<BoardProps<P, B, M>>;
  /** The board comes with a tall pad that has undo and redo, so the play screen around it is compact. */
  ownPad?: boolean;
  art?: GameArt;
  /** A place of its own for the map and the play screen. Without it they keep the night. */
  theme?: {
    /** Background classes of the shapes beside the path of the map. */
    plots: readonly string[];
    /** Where the levels stand on the map. */
    layout: MapLayout;
  };
  /** What the player was looking for, shown after a loss. Only for a game with a hidden answer. */
  Answer?: ComponentType<{ puzzle: P; board: B }>;
  /** Shown in place of the mistakes, on levels with a limited number of attempts. */
  triesLeft?: (puzzle: P, board: B, rules: LevelRules) => number;
  /** What one of those tries is called; "guess" when left out. */
  tryWord?: TryWord;
  texts: Localized<{
    chapters: string[];
    howTo: HowToStep[];
    /** By Hint.reason. */
    reasons: Record<string, string>;
    /** What to do on this level, when the rules alone do not say it. */
    goal?: (rules: LevelRules) => string;
    /** What the board says about the last move. */
    answer?: (puzzle: P, board: B) => string | null | undefined;
    /** The result of Check, when "wrong entries" does not fit. */
    check?: (marked: number) => string;
    /** Said after a loss, when the next try is not the same. */
    lost?: string;
  }>;
}
