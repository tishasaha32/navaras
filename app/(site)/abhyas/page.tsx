import { Suspense } from "react";
import Abhyas from "@/components/abhyas/Abhyas";
import { ABHYAS_PATH } from "@/lib/learner/journal";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Abhyas: a free practice journal for dancers",
  description: "A free dance practice diary for every style, from Bharatanatyam and Kathak to folk, Bollywood and contemporary. Note each session, the rhythm and tempo, and what to work on next.",
  path: ABHYAS_PATH,
  og: "abhyas",
});

export default function AbhyasPage() {
  return (
    <Suspense fallback={<section className="hero-section" style={{ minHeight: 600 }} aria-busy="true" />}>
      <Abhyas />
    </Suspense>
  );
}
