import { Suspense } from "react";
import PageSkeleton from "@/components/PageSkeleton";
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
    <Suspense fallback={<PageSkeleton />}>
      <Abhyas />
    </Suspense>
  );
}
