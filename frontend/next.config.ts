import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  env: {
    AGENT_API_URL: process.env.AGENT_API_URL,
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/prototype",
          destination: "/Prototype.html",
        },
        {
          source: "/blueprint",
          destination: "/Blueprint.html",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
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
