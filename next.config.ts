import type { NextConfig } from "next";

const r2 = process.env.NEXT_PUBLIC_R2_PUBLIC_URL ? new URL(process.env.NEXT_PUBLIC_R2_PUBLIC_URL) : null;

// Later: point photos.yourdomain.com at this Vercel project and set PHOTOS_HOST to serve /photography there.
const photosHost = process.env.PHOTOS_HOST?.trim();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    formats: ["image/webp"], // much quicker to create than AVIF on the first visit
    deviceSizes: [640, 828, 1080, 1280, 1600, 1920, 2560],
    minimumCacheTTL: 31536000, // uploads never change under the same name, so keep resized copies for a year
    remotePatterns: r2 ? [{ protocol: r2.protocol.replace(":", "") as "https" | "http", hostname: r2.hostname }] : [],
  },
  experimental: {
    serverActions: { bodySizeLimit: "4mb" }, // content JSON with many posts; images upload straight to R2
  },
  async redirects() {
    return [
      { source: "/photos", destination: "/photography", permanent: true },
      ...(photosHost
        ? [{ source: "/photography/:path*", destination: `https://${photosHost}/:path*`, permanent: true }]
        : []),
    ];
  },
  async rewrites() {
    if (!photosHost) return [];
    const onPhotos = [{ type: "host" as const, value: photosHost }];
    return {
      beforeFiles: [
        // Shared files and Next internals stay as they are; everything else maps into /photography.
        { source: "/", has: onPhotos, destination: "/photography" },
        { source: "/:path((?!_next|images|fonts|favicon|icon|apple-icon|opengraph-image|robots.txt|sitemap.xml|manifest.webmanifest|photography|admin|api).*)", has: onPhotos, destination: "/photography/:path" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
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
