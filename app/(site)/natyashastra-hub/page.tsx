import type { Metadata } from "next";
import HubLibrary from "@/components/hub/HubLibrary";
import { HUB_PATH, summarize } from "@/lib/content/hub";
import { getPublicHub } from "@/lib/content/store";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Natyashastra Hub: Theory of Indian Classical Dance",
  description:
    "Free lessons on the Natyashastra: rasa, abhinaya, hasta mudras, tala, the classical dance forms of India and more, explained in simple words, with quizzes.",
  path: HUB_PATH,
  og: "hub",
});

export default async function HubPage() {
  return <HubLibrary hub={summarize(await getPublicHub())} />;
}
