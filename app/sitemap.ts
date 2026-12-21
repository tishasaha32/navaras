import type { MetadataRoute } from "next";
import { HUB_PATH, itemHref, sectionHref } from "@/lib/content/hub";
import { getPublicHub } from "@/lib/content/store";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

/** Every public page, and every published Hub chapter. Quizzes need a login, so they're left out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}${HUB_PATH}`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/tala-metronome`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/abhyas`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/navaras-dance-company`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/navaras-weddings`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/navaras-dresses`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/contact`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.1 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.1 },
  ];
  const hub = await getPublicHub();
  const chapters: MetadataRoute.Sitemap = hub.sections.flatMap((s) => [
    { url: `${SITE_URL}${sectionHref(s)}`, changeFrequency: "monthly" as const, priority: 0.8 },
    ...s.chapters.map((c) => ({ url: `${SITE_URL}${itemHref(s, c)}`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ]);
  return [...pages, ...chapters];
}
