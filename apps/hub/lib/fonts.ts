import { Cinzel, Fredoka, JetBrains_Mono, Nunito, Space_Mono } from "next/font/google";

// The two families of the player screens; the reason is in docs/DESIGN.md, "Look".
const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], display: "swap" });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], display: "swap" });

// Only the old screens and the sandbox use these, so players do not download them up front.
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], display: "swap", preload: false });
const jetBrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"], display: "swap", preload: false });
const spaceMono = Space_Mono({
  variable: "--font-space-mono", subsets: ["latin"], weight: ["400", "700"], display: "swap", preload: false,
});

/** All CSS variables for <html>. */
export const fontVariables = [fredoka, nunito, cinzel, jetBrainsMono, spaceMono].map((font) => font.variable).join(" ");
