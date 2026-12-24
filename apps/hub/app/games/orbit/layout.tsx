import type { Metadata } from "next";
import { meta } from "@game-center/orbit/meta";

export const metadata: Metadata = {
  title: meta.name + " Puzzle",
  description: meta.description,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
