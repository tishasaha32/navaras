import type { Metadata } from "next";
import { img } from "./img";

/** The site-wide share picture (app/opengraph-image.tsx). */
const DEFAULT_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "Navaras: the Natyashastra Hub and a tala metronome" };

/** The site's public address. Set NEXT_PUBLIC_SITE_URL to change it (no trailing slash). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.navaras.in").replace(/\/$/, "");
export const SITE_NAME = "Navaras";

/**
 * Title, description, canonical address and share tags for one page, so every page has them.
 * The share picture is the site-wide one unless `image` is given; a big upload is sent at 1200px wide.
 */
export function pageMeta({
  title,
  description,
  path,
  image,
  type = "website",
  noindex = false,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article";
  noindex?: boolean;
}): Metadata {
  const share = image ? { url: img(image, "1200px", [1200]).src ?? image } : DEFAULT_IMAGE;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "en_IN",
      type,
      images: [share],
    },
    twitter: { card: "summary_large_image", title, description, images: [share.url] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** An absolute address for structured data. */
export const absolute = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`);
