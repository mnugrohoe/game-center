import type { NextConfig } from "next";
import pkg from "./package.json";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript sources; Next compiles them.
  transpilePackages: Object.keys(pkg.dependencies).filter((name) => name.startsWith("@game-center/")),
  // The list of games moved to the home page.
  redirects: async () => [{ source: "/games", destination: "/", permanent: false }],
};

export default nextConfig;
