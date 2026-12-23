import type { NextConfig } from "next";
import pkg from "./package.json";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript sources; Next compiles them.
  transpilePackages: Object.keys(pkg.dependencies).filter((name) => name.startsWith("@game-center/")),
};

export default nextConfig;
