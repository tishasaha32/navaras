import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import SectionOverview from "@/components/hub/SectionOverview";
import { HUB_PATH, sectionHref, summarize } from "@/lib/content/hub";
import { getPublicHub } from "@/lib/content/store";
import { absolute, pageMeta } from "@/lib/seo";

export const revalidate = 60;

/** Built on first visit, then cached. */
export function generateStaticParams() {
  return [];
}

type Params = { params: Promise<{ section: string }> };

/** A description of at most about 155 characters, cut at a word. */
function describe(text: string) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= 155 ? t : `${t.slice(0, 152).replace(/\s+\S*$/, "")}…`;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { section: slug } = await params;
  const s = (await getPublicHub()).sections.find((x) => x.slug === slug);
  if (!s) return { title: "Not found", robots: { index: false } };
  return pageMeta({ title: `${s.title} · Natyashastra Hub`, description: describe(s.desc || s.title), path: sectionHref(s), og: `hub/${s.slug}` });
}

/** A section's own page: the full description and its chapters and quizzes, opened from the library's cards. */
export default async function SectionPage({ params }: Params) {
  const { section: slug } = await params;
  const hub = summarize(await getPublicHub());
  const s = hub.sections.find((x) => x.slug === slug);
  if (!s || (s.chapters.length === 0 && s.quizzes.length === 0)) notFound();
  const categoryName = hub.categories.find((c) => c.id === s.cat)?.name ?? "";
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Natyashastra Hub", item: absolute(HUB_PATH) },
            { "@type": "ListItem", position: 2, name: s.title, item: absolute(sectionHref(s)) },
          ],
        }}
      />
      <SectionOverview section={s} categoryName={categoryName} />
    </>
  );
}
