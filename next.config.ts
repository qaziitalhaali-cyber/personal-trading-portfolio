import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  onDemandEntries: {
    // Keep visited dev routes warm so server vendor chunks & client bundles are never evicted mid-session
    maxInactiveAge: 10 * 60 * 1000,
    pagesBufferLength: 25,
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts"],
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  webpack: (config, { dev }) => {
    if (dev) {
      // Unbounded session memory cache: avoids PackFileCacheStrategy disk OOM without evicting vendor chunks
      config.cache = {
        type: "memory",
      };
    }
    return config;
  },
};

export default nextConfig;
