import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  env: {
    AGENT_API_URL: process.env.AGENT_API_URL,
  },
  async rewrites() {
    return [
      {
        source: "/prototype",
        destination: "/prototype.html",
      },
      {
        source: "/blueprint",
        destination: "/blueprint.html",
      },
    ];
  },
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
