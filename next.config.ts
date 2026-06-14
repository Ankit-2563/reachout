import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3", "pdf-parse"],
  // Empty turbopack config tells Next.js 16 we're aware of Turbopack
  turbopack: {},
};

export default nextConfig;

