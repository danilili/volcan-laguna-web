import type { NextConfig } from "next";

const indexable = process.env.SITE_INDEXABLE === "true";

const nextConfig: NextConfig = {
  // Pre-launch: also send noindex as a header so images and files stay out too.
  async headers() {
    if (indexable) return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  // Retreats whose date (and slug) changed: keep links already shared working.
  async redirects() {
    const movidos: [string, string][] = [["retiro-alkimiya-sagrada-febrero-2027", "retiro-alkimiya-sagrada-marzo-2027"]];
    return movidos.flatMap(([de, a]) => [
      { source: `/retiros/${de}`, destination: `/retiros/${a}`, permanent: true },
      { source: `/en/retiros/${de}`, destination: `/en/retiros/${a}`, permanent: true },
    ]);
  },
  // proxy.ts logs booking-page visits: keep the rsc / next-router-prefetch
  // headers Next strips by default, or a prefetch looks like a real visit.
  skipProxyUrlNormalize: true,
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
