import type { MetadataRoute } from "next";
import { HUB_PATH } from "@/lib/content/hub";
import { SITE_NAME } from "@/lib/seo";

/** What a phone needs to install the site as an app: its name, icons and colours. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Navaras — Indian Classical Dance",
    short_name: SITE_NAME,
    description: "Learn the Natyashastra in simple words, and practise every tala with a free metronome.",
    lang: "en",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fbf3e4",
    theme_color: "#fffbf3",
    categories: ["education", "music"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // Android cuts these to the phone's icon shape, so the logo sits well inside the edges.
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Tala metronome", short_name: "Metronome", url: "/tala-metronome" },
      { name: "Natyashastra Hub", short_name: "Hub", url: HUB_PATH },
      { name: "Abhyas practice journal", short_name: "Abhyas", url: "/abhyas" },
    ].map((s) => ({ ...s, icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] })),
  };
}
