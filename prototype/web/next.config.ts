import type { NextConfig } from "next";

// Cache Components left off: every page that matters reads per-request data.
const nextConfig: NextConfig = {
  // Admin pages read the ground-truth samples and scored runs from disk at request time.
  outputFileTracingIncludes: { "/admin/**": ["./ground-truth/**/*", "./evals/runs/*.json"] },
  // Result URLs carry a secret token: never send it to other sites in the Referer header.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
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
