import diamondOrangeOutline from "../art/diamond-orange-outline.webp";
import diamondOrangeStriped from "../art/diamond-orange-striped.webp";
import diamondOrangeSolid from "../art/diamond-orange-solid.webp";
import diamondGreenOutline from "../art/diamond-green-outline.webp";
import diamondGreenStriped from "../art/diamond-green-striped.webp";
import diamondGreenSolid from "../art/diamond-green-solid.webp";
import diamondPurpleOutline from "../art/diamond-purple-outline.webp";
import diamondPurpleStriped from "../art/diamond-purple-striped.webp";
import diamondPurpleSolid from "../art/diamond-purple-solid.webp";
import hourglassOrangeOutline from "../art/hourglass-orange-outline.webp";
import hourglassOrangeStriped from "../art/hourglass-orange-striped.webp";
import hourglassOrangeSolid from "../art/hourglass-orange-solid.webp";
import hourglassGreenOutline from "../art/hourglass-green-outline.webp";
import hourglassGreenStriped from "../art/hourglass-green-striped.webp";
import hourglassGreenSolid from "../art/hourglass-green-solid.webp";
import hourglassPurpleOutline from "../art/hourglass-purple-outline.webp";
import hourglassPurpleStriped from "../art/hourglass-purple-striped.webp";
import hourglassPurpleSolid from "../art/hourglass-purple-solid.webp";
import loveOrangeOutline from "../art/love-orange-outline.webp";
import loveOrangeStriped from "../art/love-orange-striped.webp";
import loveOrangeSolid from "../art/love-orange-solid.webp";
import loveGreenOutline from "../art/love-green-outline.webp";
import loveGreenStriped from "../art/love-green-striped.webp";
import loveGreenSolid from "../art/love-green-solid.webp";
import lovePurpleOutline from "../art/love-purple-outline.webp";
import lovePurpleStriped from "../art/love-purple-striped.webp";
import lovePurpleSolid from "../art/love-purple-solid.webp";
import type { CardType } from "../lib/types";

/** The art of every symbol a card can carry: shape, color, filling. */
const SYMBOLS: Record<`${CardType["symbol"]}-${CardType["color"]}-${CardType["texture"]}`, { src: string }> = {
  "diamond-orange-outline": diamondOrangeOutline,
  "diamond-orange-striped": diamondOrangeStriped,
  "diamond-orange-solid": diamondOrangeSolid,
  "diamond-green-outline": diamondGreenOutline,
  "diamond-green-striped": diamondGreenStriped,
  "diamond-green-solid": diamondGreenSolid,
  "diamond-purple-outline": diamondPurpleOutline,
  "diamond-purple-striped": diamondPurpleStriped,
  "diamond-purple-solid": diamondPurpleSolid,
  "hourglass-orange-outline": hourglassOrangeOutline,
  "hourglass-orange-striped": hourglassOrangeStriped,
  "hourglass-orange-solid": hourglassOrangeSolid,
  "hourglass-green-outline": hourglassGreenOutline,
  "hourglass-green-striped": hourglassGreenStriped,
  "hourglass-green-solid": hourglassGreenSolid,
  "hourglass-purple-outline": hourglassPurpleOutline,
  "hourglass-purple-striped": hourglassPurpleStriped,
  "hourglass-purple-solid": hourglassPurpleSolid,
  "love-orange-outline": loveOrangeOutline,
  "love-orange-striped": loveOrangeStriped,
  "love-orange-solid": loveOrangeSolid,
  "love-green-outline": loveGreenOutline,
  "love-green-striped": loveGreenStriped,
  "love-green-solid": loveGreenSolid,
  "love-purple-outline": lovePurpleOutline,
  "love-purple-striped": lovePurpleStriped,
  "love-purple-solid": lovePurpleSolid,
};

export const symbolOf = ({ symbol, color, texture }: CardType): string => SYMBOLS[`${symbol}-${color}-${texture}`].src;
