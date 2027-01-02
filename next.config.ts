import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Self-contained server in .next/standalone, which the Docker image runs (deploy/web.Dockerfile)
  output: "standalone",
  experimental: {
    // Keep visited pages in the browser for 30 s, so switching back and forth between tabs needs no server request.
    // Our own changes (Server Actions) clear the cache immediately, changes by others show up after 30 s at the latest.
    staleTimes: { dynamic: 30 },
  },
  // The Python API (backend/) runs as its own server on port 8000 (npm run dev).
  // With Docker, the proxy already sends these paths to the API container (deploy/stack.yml).
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: "http://127.0.0.1:8000/api/v1/:path*" }];
  },
};

// Loads the messages for each request from src/i18n/request.ts
export default createNextIntlPlugin()(nextConfig);
