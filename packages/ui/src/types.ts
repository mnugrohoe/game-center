/**
 * @game-center/ui/types
 *
 * UI types. Also re-exports the core types, so screens need one import.
 */
import type React from "react";
import type { LogoIconProps } from "./components/ui/Grid";

export * from "@game-center/puzzle-core/types";

// ── 5. REACT & UI ARCHITECTURE ───────────────────────────────────────────────

/**
 * Standard utility mapping metadata payload schema layout for interface tab item arrays.
 */
export interface TabItem {
  id: string;
  label: string;
  icon: string;
}

/** The three structural tabs explicitly mounted inside every game workspace layout wrapper view. */
export type GameTabId = "game" | "solver" | "generator";

/** Explicit UI selection filter target options for procedural layout generation processes. */
export type GeneratorMode = "Difficulty" | "Level" | "Customs";

/** Active workspace execution control focus configuration identifiers. */
export type ToolSelectionMode = "Generator" | "Solver";

// ── 6. COMPONENT PROP INHERITANCE ────────────────────────────────────────────

/** Inherited standard CSS styling string class reference attributes assigned directly to standard structural `<div>` boundaries. */
export type ClassNameType = React.HTMLAttributes<HTMLDivElement>["className"];

/** Explicit structural HTML element React CSS inline style properties payload wrapper object types. */
export type StyleType = React.HTMLAttributes<HTMLDivElement>["style"];

/** Extends the native HTML button attributes specification for generic standard component composition. */
export type ButtonType = React.ButtonHTMLAttributes<HTMLButtonElement>;

/** * Extends the native HTML div attributes specification for generic structural layout composition.
 */
export type DivType = React.HTMLAttributes<HTMLDivElement>;

/** * Extends the native HTML input attributes specification for generic structural layout composition.
 */
export type InputType = React.HTMLAttributes<HTMLInputElement>;

/**
 * Standardized generic encapsulation mapping model wrapper targeting unified mutual React `useState` prop hook pipelines.
 * @template T The underlying element data structure tracking mutation events.
 */
export type StateProp<T> = {
  value: T;
  setValue: React.Dispatch<React.SetStateAction<T>>;
};

/** A rendered WebP, as a static import gives it. */
export interface ArtImage {
  src: string;
  width: number;
  height: number;
}

/** The pictures of one game, from scripts/art. */
/** How the pieces of a game move when a level is won. */
export type Flight = "burst" | "stack" | "rain" | "orbit" | "flip" | "rise";

export interface GameArt {
  flight: Flight;
  /** Shown on the game's card. */
  cover: ArtImage;
  /** Fly about when a level is won. */
  pieces: readonly ArtImage[];
}

export interface GameMetadata {
  id: string;
  name: string;
  description: string;
  version: string;
  icon: React.ComponentType<LogoIconProps>;
  tags: string[];
  rules: string[];
}
