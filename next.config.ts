import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker build sets BUILD_STANDALONE=1 to get a small self-contained server.
  // Local `npm start` and Vercel use the normal output.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
