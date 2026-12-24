import type { NextConfig } from "next";
import pkg from "./package.json";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript sources; Next compiles them.
  transpilePackages: Object.keys(pkg.dependencies).filter((name) => name.startsWith("@game-center/")),
  // The list of games moved to the home page.
  // Trail was called Arukone until version 0.5.
  redirects: async () => [
    { source: "/games", destination: "/", permanent: false },
    { source: "/games/arukone", destination: "/games/trail", permanent: true },
  ],
};

export default nextConfig;
