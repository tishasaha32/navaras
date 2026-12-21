import { notFound, permanentRedirect } from "next/navigation";
import { itemHref } from "@/lib/content/hub";
import { getPublicHub } from "@/lib/content/store";

export const revalidate = 60;

/** Built on first visit, then cached. */
export function generateStaticParams() {
  return [];
}

/** A section's address opens its first chapter, with a permanent (308) redirect. */
export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section: slug } = await params;
  const s = (await getPublicHub()).sections.find((x) => x.slug === slug);
  const first = s?.chapters[0] ?? s?.quizzes[0];
  if (!s || !first) notFound();
  permanentRedirect(itemHref(s, first));
}
