import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb", // Profilbilder bis 5 MB. Videos gehen direkt zu R2, nicht durch den Server
    },
  },
};

export default nextConfig;