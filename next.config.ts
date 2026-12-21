import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Titles and descriptions go in the page head for every visitor, not streamed in later:
  // link previews (WhatsApp, Facebook, LinkedIn) and some search engines only read the head.
  htmlLimitedBots: /.*/,
  images: {
    formats: ["image/avif", "image/webp"],
    // 30 days. Uploads get a new name when they change; built-in pictures rarely do.
    minimumCacheTTL: 2592000,
  },
  experimental: {
    // Uploads go through server actions: a little above MAX_VIDEO_MB in lib/content/hub.ts.
    serverActions: { bodySizeLimit: "101mb" },
  },
};

export default nextConfig;
