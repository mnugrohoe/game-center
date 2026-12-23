import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Gate } from "./Gate";

export const metadata: Metadata = {
  title: { default: "Sandbox", template: "%s | Sandbox" },
  robots: { index: false },
};

/** Developer tools. Nothing below this folder may touch a player's progress. */
export default function SandboxLayout({ children }: { children: ReactNode }) {
  return <Gate>{children}</Gate>;
}
