import type { Metadata } from "next";
import { MotionRoot } from "@game-center/ui/components/ui/MotionRoot";
import "./globals.css";
import { fontVariables } from "@/lib/fonts";

export const metadata: Metadata = {
  title:       "Game Center",
  description: "Logic puzzles at your own pace: Orbit, Kings, Shikaku, Trio, Trail, and Tower.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-screen flex flex-col antialiased">
        <MotionRoot>{children}</MotionRoot>
      </body>
    </html>
  );
}
