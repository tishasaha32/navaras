import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import SectionReader from "@/components/hub/SectionReader";
import { HUB_PATH, itemHref, lessonText, summarize, type Hub } from "@/lib/content/hub";
import { getPublicHub } from "@/lib/content/store";
import { SITE_NAME, absolute, pageMeta } from "@/lib/seo";

export const revalidate = 60;

/** Built on first visit, then cached. */
export function generateStaticParams() {
  return [];
}

/** A description of at most about 155 characters, cut at a word. */
function describe(text: string, fallback: string) {
  const t = text.replace(/\s+/g, " ").trim() || fallback;
  if (t.length <= 155) return t;
  return `${t.slice(0, 152).replace(/\s+\S*$/, "")}…`;
}

type Params = { params: Promise<{ section: string; item: string }> };

function find(hub: Hub, sectionSlug: string, itemSlug: string) {
  const idx = hub.sections.findIndex((x) => x.slug === sectionSlug);
  const section = hub.sections[idx];
  if (!section) return null;
  const ci = section.chapters.findIndex((c) => c.slug === itemSlug);
  if (ci !== -1) return { idx, section, view: { kind: "chapter" as const, index: ci } };
  const qi = section.quizzes.findIndex((q) => q.slug === itemSlug);
  if (qi !== -1) return { idx, section, view: { kind: "quiz" as const, index: qi } };
  return null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { section, item } = await params;
  const found = find(await getPublicHub(), section, item);
  if (!found) return { title: "Not found", robots: { index: false } };
  const { section: s, view } = found;
  const entry = view.kind === "chapter" ? s.chapters[view.index] : s.quizzes[view.index];
  const isChapter = view.kind === "chapter";
  return pageMeta({
    title: isChapter ? `${entry.title} · ${s.title}` : `${entry.title} — ${s.title} quiz`,
    description: isChapter ? describe(s.chapters[view.index].desc || lessonText(s.chapters[view.index].body), s.desc) : describe(s.desc, s.title),
    path: itemHref(s, entry),
    og: isChapter ? `hub/${s.slug}/${entry.slug}` : "hub",
    type: isChapter ? "article" : "website",
    // Quizzes need a login, so there's nothing for a search engine to show.
    noindex: !isChapter,
  });
}

export default async function ItemPage({ params }: Params) {
  const { section, item } = await params;
  const hub = await getPublicHub();
  const found = find(hub, section, item);
  if (!found) notFound();
  const summary = summarize(hub);
  const next = hub.sections.length > 1 ? summary.sections[(found.idx + 1) % hub.sections.length] : undefined;
  const s = found.section;
  const chapter = found.view.kind === "chapter" ? s.chapters[found.view.index] : undefined;
  const url = absolute(itemHref(s, chapter ?? s.quizzes[found.view.index]));
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Natyashastra Hub", item: absolute(HUB_PATH) },
      { "@type": "ListItem", position: 2, name: s.title, item: absolute(`${HUB_PATH}/${s.slug}`) },
      ...(chapter ? [{ "@type": "ListItem", position: 3, name: chapter.title, item: url }] : []),
    ],
  };
  const article = chapter && {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: chapter.title,
    description: describe(chapter.desc || lessonText(chapter.body), s.desc),
    url,
    mainEntityOfPage: url,
    inLanguage: "en",
    isAccessibleForFree: true,
    ...(s.img ? { image: absolute(s.img) } : {}),
    articleSection: s.title,
    isPartOf: { "@type": "CreativeWorkSeries", name: s.title, url: absolute(`${HUB_PATH}/${s.slug}`) },
    author: { "@type": "Organization", name: SITE_NAME, url: absolute("/") },
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: absolute("/icon.png") } },
  };
  return (
    <>
    <JsonLd data={article ? [breadcrumbs, article] : breadcrumbs} />
    <SectionReader
      key={`${found.section.id}-${found.view.kind}-${found.view.index}`}
      section={found.section}
      view={found.view}
      summary={summary}
      categoryName={hub.categories.find((c) => c.id === found.section.cat)?.name ?? ""}
      nextSection={next}
    />
    </>
  );
}
