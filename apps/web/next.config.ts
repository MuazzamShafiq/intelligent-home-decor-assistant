import type { NextConfig } from "next";

// [Build and setup] Next.js compiles the three shared TypeScript packages used by the website and its API
// routes.
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The shared packages ship TypeScript source.
  transpilePackages: ["@decor/scene", "@decor/render3d", "@decor/cloud"],
};

export default nextConfig;
