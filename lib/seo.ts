import type { Metadata } from "next";

/** A share card drawn by app/og/[...key]/route.tsx (lib/og.tsx). */
export const ogImage = (key: string, alt = "Navaras: the Natyashastra Hub and a tala metronome") => ({ url: `/og/${key}`, width: 1200, height: 630, alt });

/** The site's public address. Set NEXT_PUBLIC_SITE_URL to change it (no trailing slash). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.navaras.in").replace(/\/$/, "");
export const SITE_NAME = "Navaras";

/**
 * Title, description, canonical address and share tags for one page, so every page has them.
 * The share picture is the card named by `og` (see app/og/[...key]/route.tsx), the home one by default.
 */
export function pageMeta({
  title,
  description,
  path,
  og = "home",
  type = "website",
  noindex = false,
}: {
  title: string;
  description: string;
  path: string;
  og?: string;
  type?: "website" | "article";
  noindex?: boolean;
}): Metadata {
  const share = ogImage(og, title);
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
