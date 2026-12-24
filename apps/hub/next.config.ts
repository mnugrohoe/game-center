import type { NextConfig } from "next";
import pkg from "./package.json";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript sources; Next compiles them.
  transpilePackages: Object.keys(pkg.dependencies).filter((name) => name.startsWith("@game-center/")),
  // The list of games moved to the home page.
  // Trail was called Arukone until version 0.5.
  redirects: async () => [
    { source: "/games", destination: "/", permanent: false },
    // Orbit was called Mambo and Trio was called Sets until version 0.5.
    { source: "/games/mambo/:path*", destination: "/games/orbit/:path*", permanent: true },
    { source: "/games/sets/:path*", destination: "/games/trio/:path*", permanent: true },
    { source: "/games/arukone", destination: "/games/trail", permanent: true },
  ],
};

export default nextConfig;
