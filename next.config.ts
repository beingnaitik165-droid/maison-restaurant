import type { NextConfig } from "next";

// Anything named NEXT_PUBLIC_ can end up in visitors' browsers. A secret key there would open the whole database.
for (const [name, value] of Object.entries(process.env)) {
  if (name.startsWith("NEXT_PUBLIC_") && value?.startsWith("sb_secret_")) {
    throw new Error(`${name} contains a Supabase SECRET key. Delete that line from .env.local (and from Vercel), then try again. See supabase/README.md.`);
  }
}

const supabaseUrl = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL) : null;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-*" },
      // Dish photos uploaded in the admin area.
      ...(supabaseUrl ? [{ protocol: "https" as const, hostname: supabaseUrl.hostname, pathname: "/storage/v1/object/public/menu-images/**" }] : []),
    ],
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    // Keep resized photos for 31 days instead of refetching them.
    minimumCacheTTL: 2678400,
  },
  experimental: {
    // Dish photos are sent to the server before they are stored. The database folder refuses anything over 4 MB.
    serverActions: { bodySizeLimit: "4.4mb" },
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
